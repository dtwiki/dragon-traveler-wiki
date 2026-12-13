import { isModerator } from '../auth';
import { cosmeticsFromRow, type CosmeticColumns } from '../cosmetics';
import { presentItem, rateLimit, readJson, withEdgeCache } from '../helpers';
import type { App, ItemRow } from '../helpers';
import {
  getSessionUser,
  isResponse,
  requireActiveUser,
  requireUser,
} from '../security';
import { activeSuspension } from '../suspension';
import type { Provider } from '../types';
import { nowSeconds } from '../time';
import { parseProfile, validateCosmeticReferences } from '../validation';

const COSMETIC_COLUMNS = {
  avatar: 'avatar_slug',
  frame: 'frame_slug',
  title: 'title_slug',
} as const;

const PUBLIC_PROFILE_PAGE_SIZE = 50;

export function registerProfileRoutes(app: App) {
  // Everyone whose profile is worth a page: people with something published
  // who aren't deleted or suspended. The site build prerenders one page each.
  // A suspension can leave a person's items published, so the item lists alone
  // would include suspended people.
  app.get('/v1/users', (c) =>
    withEdgeCache(c, 60, async () => {
      const limit = Math.min(
        PUBLIC_PROFILE_PAGE_SIZE,
        Math.max(
          1,
          Number.parseInt(c.req.query('limit') ?? '', 10) ||
            PUBLIC_PROFILE_PAGE_SIZE,
        ),
      );
      const cursor = c.req.query('cursor');
      const result = await c.env.DB.prepare(
        `SELECT u.id, u.display_name, u.avatar_slug, u.frame_slug, u.title_slug,
            SUM(i.kind = 'team') AS teams,
            SUM(i.kind = 'tier_list') AS tier_lists,
            SUM(i.score) AS upvotes
           FROM users u
           JOIN community_items i ON i.owner_user_id = u.id AND i.status = 'published'
          WHERE u.deleted_at IS NULL
            AND u.suspension_permanent = 0
            AND (u.suspended_until IS NULL OR u.suspended_until <= ?)
            ${cursor ? 'AND u.id > ?' : ''}
          GROUP BY u.id ORDER BY u.id LIMIT ?`,
      )
        .bind(nowSeconds(), ...(cursor ? [cursor] : []), limit + 1)
        .all<
          CosmeticColumns & {
            id: string;
            display_name: string;
            teams: number;
            tier_lists: number;
            upvotes: number;
          }
        >();
      const rows = result.results;
      const visible = rows.slice(0, limit);
      return c.json({
        items: visible.map((row) => ({
          id: row.id,
          displayName: row.display_name,
          cosmetics: cosmeticsFromRow(row),
          stats: {
            teams: row.teams,
            tierLists: row.tier_lists,
            upvotes: row.upvotes,
          },
        })),
        nextCursor: rows.length > limit ? (visible.at(-1)?.id ?? null) : null,
      });
    }),
  );

  app.get('/v1/users/:id', (c) =>
    withEdgeCache(c, 60, async () => {
      const row = await c.env.DB.prepare(
        `SELECT id, display_name, avatar_url, avatar_slug, frame_slug, title_slug, role,
            suspended_until, suspension_permanent, suspension_reason
           FROM users WHERE id = ? AND deleted_at IS NULL`,
      )
        .bind(c.req.param('id'))
        .first<
          CosmeticColumns & {
            id: string;
            display_name: string;
            avatar_url: string | null;
            role: 'user' | 'moderator';
            suspended_until: number | null;
            suspension_permanent: number;
            suspension_reason: string;
          }
        >();
      if (!row) return c.json({ error: 'Not found' }, 404);
      const viewer = await getSessionUser(c);
      // Suspension details are only visible to moderators.
      let moderation:
        | {
            canSuspend: boolean;
            suspension: ReturnType<typeof activeSuspension>;
            role: 'user' | 'moderator';
            canChangeRole: boolean;
          }
        | undefined;
      if (viewer?.role === 'moderator') {
        const identities = await c.env.DB.prepare(
          'SELECT provider, provider_user_id FROM oauth_identities WHERE user_id = ?',
        )
          .bind(row.id)
          .all<{ provider: Provider; provider_user_id: string }>();
        moderation = {
          canSuspend: row.role !== 'moderator' && row.id !== viewer.id,
          suspension: activeSuspension(row, nowSeconds()),
          role: row.role,
          // People named in MODERATOR_IDENTITIES are re-granted at every sign-in, so
          // demoting them here would silently undo itself.
          canChangeRole:
            row.id !== viewer.id &&
            !identities.results.some((identity) =>
              isModerator(c.env, identity.provider, identity.provider_user_id),
            ),
        };
      }
      const stats = await c.env.DB.prepare(
        `SELECT COALESCE(SUM(kind = 'team'), 0) AS teams,
            COALESCE(SUM(kind = 'tier_list'), 0) AS tier_lists,
            COALESCE(SUM(score), 0) AS upvotes
       FROM community_items WHERE owner_user_id = ? AND status = 'published'`,
      )
        .bind(row.id)
        .first<{ teams: number; tier_lists: number; upvotes: number }>();
      return c.json({
        user: {
          id: row.id,
          displayName: row.display_name,
          avatarUrl: row.avatar_url,
          cosmetics: cosmeticsFromRow(row),
          stats: {
            teams: stats?.teams ?? 0,
            tierLists: stats?.tier_lists ?? 0,
            upvotes: stats?.upvotes ?? 0,
          },
          moderation,
        },
      });
    }),
  );

  // Cosmetics show next to everything the user has published, so a suspended
  // account can't change them.
  app.patch('/v1/me/profile', async (c) => {
    const user = await requireActiveUser(c);
    if (isResponse(user)) return user;
    const limited = await rateLimit(c, user, 'profile');
    if (limited) return limited;
    const payload = parseProfile(await readJson(c));
    await validateCosmeticReferences(c.env, payload);
    const fields = (
      Object.keys(COSMETIC_COLUMNS) as (keyof typeof COSMETIC_COLUMNS)[]
    ).filter((field) => payload[field] !== undefined);
    if (fields.length > 0) {
      await c.env.DB.prepare(
        `UPDATE users SET ${fields.map((field) => `${COSMETIC_COLUMNS[field]} = ?`).join(', ')},
            updated_at = ? WHERE id = ?`,
      )
        .bind(
          ...fields.map((field) => payload[field] ?? null),
          nowSeconds(),
          user.id,
        )
        .run();
    }
    return c.json({
      cosmetics: { ...user.cosmetics, ...payload },
    });
  });

  app.get('/v1/me/items', async (c) => {
    const user = await getSessionUser(c);
    if (!user) return c.json({ error: 'Authentication required' }, 401);
    const result = await c.env.DB.prepare(
      `SELECT i.*, u.display_name, u.avatar_url, u.avatar_slug, u.frame_slug, u.title_slug,
      0 AS viewer_voted
    FROM community_items i JOIN users u ON u.id = i.owner_user_id
    WHERE i.owner_user_id = ? AND i.status != 'deleted' ORDER BY i.updated_at DESC`,
    )
      .bind(user.id)
      .all<ItemRow>();
    return c.json({
      items: result.results.map((row) => presentItem(row, user.id)),
    });
  });

  app.get('/v1/me/reports', async (c) => {
    const user = await getSessionUser(c);
    if (!user) return c.json({ error: 'Authentication required' }, 401);
    const result = await c.env.DB.prepare(
      `SELECT r.id, r.item_id, r.reason, r.note, r.status, r.resolution_note, r.created_at,
            i.kind, i.title, i.slug, i.status AS item_status
       FROM reports r JOIN community_items i ON i.id = r.item_id
      WHERE r.reporter_user_id = ? ORDER BY r.created_at DESC LIMIT 100`,
    )
      .bind(user.id)
      .all();
    await c.env.DB.prepare('UPDATE users SET reports_seen_at = ? WHERE id = ?')
      .bind(nowSeconds(), user.id)
      .run();
    return c.json({ reports: result.results });
  });

  // Lets a reporter withdraw a report that no moderator has handled yet.
  app.delete('/v1/me/reports/:id', async (c) => {
    const user = await requireUser(c);
    if (isResponse(user)) return user;
    const report = await c.env.DB.prepare(
      'SELECT status FROM reports WHERE id = ? AND reporter_user_id = ?',
    )
      .bind(c.req.param('id'), user.id)
      .first<{ status: string }>();
    if (!report) return c.json({ error: 'Not found' }, 404);
    if (report.status !== 'open')
      return c.json({ error: 'Only open reports can be withdrawn' }, 409);
    await c.env.DB.prepare('DELETE FROM reports WHERE id = ?')
      .bind(c.req.param('id'))
      .run();
    return c.json({ ok: true });
  });
}
