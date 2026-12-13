import ListPageHeader from '@/components/layout/ListPageHeader';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import SectionJumpNav from '@/components/layout/SectionJumpNav';
import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import { StaticSurface } from '@/components/ui/Surface';
import { useGradientAccent } from '@/hooks';
import {
  Anchor,
  Container,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import type { IconType } from 'react-icons';
import {
  IoCalendarOutline,
  IoFlagOutline,
  IoGiftOutline,
  IoHelpCircleOutline,
  IoInformationCircleOutline,
  IoLinkOutline,
  IoPeople,
  IoPersonOutline,
  IoSearch,
  IoServerOutline,
  IoShieldCheckmarkOutline,
  IoThumbsUpOutline,
  IoTicketOutline,
} from 'react-icons/io5';
import { Link } from 'react-router';
import { PAGE_WIDTH } from '@/constants/ui';

type FAQItem = {
  question: string;
  answer: React.ReactNode;
  icon: IconType;
  color: string;
};

type FAQSection = {
  id: string;
  navLabel: string;
  title: string;
  description: string;
  items: FAQItem[];
};

const FAQ_SECTIONS: FAQSection[] = [
  {
    id: 'faq-navigation',
    navLabel: 'Finding Pages',
    title: 'Finding Your Way',
    description: 'Where to start and how to reach the page or data you need.',
    items: [
      {
        question: 'Where can I find beginner and progression advice?',
        answer: (
          <>
            Start with the{' '}
            <Anchor component={Link} to="/toolbox/beginner-qa">
              Beginner Q&amp;A
            </Anchor>{' '}
            for early-game priorities and spending, then use the{' '}
            <Anchor component={Link} to="/tier-list">
              Tier List
            </Anchor>{' '}
            and{' '}
            <Anchor component={Link} to="/teams">
              Teams
            </Anchor>{' '}
            to plan your lineup. Treat tier lists as guidance: your copies, gear
            and team synergy matter as much as a ranking.
          </>
        ),
        icon: IoHelpCircleOutline,
        color: 'cyan',
      },
      {
        question: 'How do I quickly find characters, gear, or guides?',
        answer: (
          <>
            Use the global search button in the header (or press /) when you
            know part of a name; it jumps straight to entries and guide pages.
            Use the sidebar to browse by category.
          </>
        ),
        icon: IoSearch,
        color: 'teal',
      },
      {
        question: 'Where can I see current events and summon banners?',
        answer: (
          <>
            <Anchor component={Link} to="/events">
              Events
            </Anchor>{' '}
            lists active and past in-game events, and{' '}
            <Anchor component={Link} to="/banners">
              Banners
            </Anchor>{' '}
            has the history of summon banners with their featured characters.
          </>
        ),
        icon: IoCalendarOutline,
        color: 'blue',
      },
      {
        question: 'Where can I check active and expired redemption codes?',
        answer: (
          <>
            Open{' '}
            <Anchor component={Link} to="/codes">
              Codes
            </Anchor>{' '}
            for one consolidated list of active and expired entries.
          </>
        ),
        icon: IoTicketOutline,
        color: 'accent',
      },
      {
        question: 'Where do I look up items and affection gifts?',
        answer: (
          <>
            <Anchor component={Link} to="/resources">
              Resources
            </Anchor>{' '}
            covers items and currencies and where to get them.{' '}
            <Anchor component={Link} to="/affection">
              Affection
            </Anchor>{' '}
            lists every gift, the factions that favour it and the points each
            affection level needs.
          </>
        ),
        icon: IoGiftOutline,
        color: 'pink',
      },
      {
        question: 'Where are calculators and planning tools located?',
        answer: (
          <>
            You can find tools like the{' '}
            <Anchor component={Link} to="/toolbox/star-upgrade-calculator">
              Star Upgrade Calculator
            </Anchor>
            ,{' '}
            <Anchor component={Link} to="/toolbox/mythic-summon-calculator">
              Mythic Summon Calculator
            </Anchor>
            , and{' '}
            <Anchor component={Link} to="/toolbox/diamond-calculator">
              Diamond Calculator
            </Anchor>{' '}
            under Toolbox &gt; Calculators.
          </>
        ),
        icon: IoInformationCircleOutline,
        color: 'grape',
      },
    ],
  },
  {
    id: 'faq-wiki-data',
    navLabel: 'Wiki Data',
    title: 'Wiki Data & Technical Notes',
    description: 'How data is maintained and how site behavior works.',
    items: [
      {
        question: 'Where does the wiki get its data?',
        answer: (
          <>
            Game data such as characters, gear, skills and events is mined
            directly from the game client, so names and numbers match the game.
            Guides, tier lists and teams are written by players.
          </>
        ),
        icon: IoServerOutline,
        color: 'indigo',
      },
      {
        question: 'How often is the wiki updated?',
        answer: (
          <>
            Updates are made continuously as new content and corrections are
            submitted. Notable changes are tracked on{' '}
            <Anchor component={Link} to="/changelog">
              Changelog
            </Anchor>
            .
          </>
        ),
        icon: IoInformationCircleOutline,
        color: 'grape',
      },
      {
        question: 'Can I suggest edits or report incorrect data?',
        answer: (
          <>
            Use the Report issue button on mined catalog pages for corrections.
            Codes and useful links still accept suggestions. For publishing your
            own teams and tier lists, see the Community Publishing section
            below.
          </>
        ),
        icon: IoLinkOutline,
        color: 'indigo',
      },
      {
        question: 'Does the wiki save my settings?',
        answer: (
          <>
            Yes. Preferences like view mode, filters, sorting, sidebar state,
            and code tracking are saved in your browser local storage.
          </>
        ),
        icon: IoInformationCircleOutline,
        color: 'grape',
      },
      {
        question: 'How do I sort database items while using grid view?',
        answer: (
          <>
            Switch to list view, set your sort order, then return to grid view.
            Your selected sort order persists.
          </>
        ),
        icon: IoSearch,
        color: 'teal',
      },
      {
        question: 'Are external references and helper tools available?',
        answer: (
          <>
            Yes. The{' '}
            <Anchor component={Link} to="/toolbox/useful-links">
              Useful Links
            </Anchor>{' '}
            page collects official and community resources.
          </>
        ),
        icon: IoLinkOutline,
        color: 'indigo',
      },
    ],
  },
  {
    id: 'faq-community',
    navLabel: 'Community',
    title: 'Community Publishing',
    description: 'Publishing, voting, reporting, and managing your account.',
    items: [
      {
        question: 'How do I publish a team or tier list?',
        answer: (
          <>
            Build it in the{' '}
            <Anchor component={Link} to="/teams">
              Teams
            </Anchor>{' '}
            or{' '}
            <Anchor component={Link} to="/tier-list">
              Tier List
            </Anchor>{' '}
            builder, then hit Publish. You'll need to sign in with Discord or
            GitHub first — publishing is immediate, and you can edit or delete
            it later. See the{' '}
            <Anchor component={Link} to="/community-guidelines">
              Community Guidelines
            </Anchor>{' '}
            for what's expected.
          </>
        ),
        icon: IoPeople,
        color: 'blue',
      },
      {
        question: 'How does voting and reporting work?',
        answer: (
          <>
            Any published team or tier list can be upvoted once per account (you
            can't vote on your own). Use Report on anything that breaks the
            Community Guidelines — spam, broken data, or abusive content — and a
            moderator will review it.
          </>
        ),
        icon: IoThumbsUpOutline,
        color: 'teal',
      },
      {
        question: 'What happens to something I report?',
        answer: (
          <>
            A moderator reviews it and may dismiss it, hide it, or remove it.
            You can check the status and any moderator notes on your{' '}
            <Anchor component={Link} to="/account">
              account page
            </Anchor>
            , which also shows an unread badge when one of your reports gets
            resolved.
          </>
        ),
        icon: IoFlagOutline,
        color: 'red',
      },
      {
        question: 'Can I link both Discord and GitHub to one account?',
        answer: (
          <>
            Yes — link both from your{' '}
            <Anchor component={Link} to="/account">
              account page
            </Anchor>
            , and choose which one is your primary identity (its name and avatar
            are what's shown publicly). You can unlink either one as long as the
            other stays linked, or delete your account entirely.
          </>
        ),
        icon: IoPersonOutline,
        color: 'grape',
      },
      {
        question:
          "What's the difference between a local draft and a published item?",
        answer: (
          <>
            Saved drafts (My Saved tab) live only in your browser and are never
            public. Publishing makes it visible to everyone, tied to your real
            signed-in identity, and eligible for voting and reports.
          </>
        ),
        icon: IoInformationCircleOutline,
        color: 'grape',
      },
      {
        question: 'Who moderates published content, and how?',
        answer: (
          <>
            Moderators review reported content and can also browse
            published/hidden items directly from the{' '}
            <Anchor component={Link} to="/moderation">
              Moderation
            </Anchor>{' '}
            page. See the{' '}
            <Anchor component={Link} to="/privacy">
              Privacy Policy
            </Anchor>{' '}
            for what account data is collected and how to control it.
          </>
        ),
        icon: IoShieldCheckmarkOutline,
        color: 'orange',
      },
    ],
  },
];

function FAQCard({
  question,
  answer,
  icon: Icon,
  color,
  accentColor,
}: {
  question: string;
  answer: React.ReactNode;
  icon: IconType;
  color: string;
  accentColor: string;
}) {
  return (
    <StaticSurface p={{ base: 'sm', sm: 'md' }}>
      <Stack gap="xs">
        <Group gap="xs" wrap="nowrap" align="flex-start">
          <ThemeIcon
            variant="light"
            color={color === 'accent' ? accentColor : color}
            radius="md"
            size="md"
          >
            <Icon size={16} />
          </ThemeIcon>
          <Text fw={700} style={{ flex: 1 }}>
            {question}
          </Text>
        </Group>
        <Text size="sm" c="dimmed" pl={{ base: 0, sm: 36 }}>
          {answer}
        </Text>
      </Stack>
    </StaticSurface>
  );
}

function FAQSectionCard({
  section,
  accentColor,
}: {
  section: FAQSection;
  accentColor: string;
}) {
  return (
    <CollapsibleSectionCard
      id={section.id}
      color={accentColor}
      header={
        <Stack gap={2}>
          <Title order={2} size="h3">
            {section.title}
          </Title>
          <Text size="sm" c="dimmed">
            {section.description}
          </Text>
        </Stack>
      }
    >
      <Stack gap="xs">
        {section.items.map((item) => (
          <FAQCard
            key={item.question}
            question={item.question}
            answer={item.answer}
            icon={item.icon}
            color={item.color}
            accentColor={accentColor}
          />
        ))}
      </Stack>
    </CollapsibleSectionCard>
  );
}

const JUMP_SECTIONS = FAQ_SECTIONS.map(({ id, navLabel }) => ({
  id,
  label: navLabel,
}));

export default function FAQ() {
  const { accent } = useGradientAccent();

  return (
    <Container size={PAGE_WIDTH.READING} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="lg">
        <ListPageHeader
          title="FAQ"
          description="Quick answers about using the wiki: finding pages, where its data comes from, and community publishing."
        >
          <DataCorrectionButton entityType="FAQ" />
        </ListPageHeader>

        <SectionJumpNav sections={JUMP_SECTIONS} />

        <Stack gap="md">
          {FAQ_SECTIONS.map((section) => (
            <FAQSectionCard
              key={section.id}
              section={section}
              accentColor={accent.primary}
            />
          ))}
        </Stack>
      </Stack>
    </Container>
  );
}
