/**
 * Service, AI tool, and industry pages rendered by src/pages/[slug].astro.
 * Adding an entry also adds it to the sitemap, footer, homepage, and llms.txt.
 */
export type LandingGroup = 'service' | 'tool' | 'industry';

export interface LandingPage {
  slug: string;
  group: LandingGroup;
  /** Short name for links and breadcrumbs. */
  label: string;
  /** One line for link cards. */
  blurb: string;
  title: string;
  description: string;
  service: string;
  eyebrow: string;
  h1: string;
  lede: string;
  bookHref: string;
  bookLabel?: string;
  panel: { title: string; context: string; heading: string; rows: { src: string; what: string; state: string; ok?: boolean }[] };
  problems: { heading: string; intro: string; items: { title: string; text: string }[] };
  steps: { heading: string; items: [title: string, text: string][] };
  /** Dark section with the detail that is specific to this page. */
  depth: { eyebrow: string; heading: string; paragraphs: string[]; points: string[]; source?: { label: string; href: string }[] };
  rates: { heading: string; side: string; done: string };
  faqHeading: string;
  faqs: { q: string; a: string }[];
  /** Two slugs from this file. */
  related: [string, string];
  /** File name in src/content/guides, without .md. */
  guide: string;
  cta: string;
}

export const landingPages: LandingPage[] = [
  {
    slug: 'ai-training',
    group: 'service',
    label: 'AI training for teams',
    blurb: 'Hands-on sessions on your own computers, using your own work.',
    title: 'AI Training in San Diego for Teams | San Diego AI',
    description: 'Hands-on AI training in San Diego for business teams. ChatGPT, Claude, Gemini, or Copilot, taught at your desks on your real work. First visit free.',
    service: 'AI training for business teams',
    eyebrow: 'AI training · San Diego',
    h1: 'Hands-on AI training for San Diego teams.',
    lede: 'We sit with your staff and practice on the emails, estimates, and reports they already do. No lecture and no generic prompt list.',
    bookHref: '/book?service=improve&location=onsite',
    bookLabel: 'Plan a team session',
    panel: {
      title: 'Training plan', context: 'Example office · 6 seats', heading: 'One session, by role',
      rows: [
        { src: 'Front desk', what: 'Reply drafts from the shared inbox', state: 'Practiced' },
        { src: 'Estimator', what: 'Site notes to a first-draft scope', state: 'Practiced' },
        { src: 'Owner', what: 'What staff must never paste in', state: 'Written down', ok: false },
      ],
    },
    problems: {
      heading: 'What AI training should fix for your team',
      intro: 'Most teams don’t need an introduction to AI. They need the gap closed between the one person who uses it well and everyone else.',
      items: [
        { title: 'One power user, five skeptics', text: 'We turn that person’s best prompts into shared templates, then have each seat run them on a live task.' },
        { title: 'Paid seats nobody opens', text: 'We find the two or three tasks per role where AI earns its place and skip the rest.' },
        { title: 'Staff on personal accounts', text: 'We move work into the company workspace, so chats and files stay with the business when people leave.' },
        { title: 'No rule about private data', text: 'You leave with a one-page policy in plain English: what is fine, what needs asking, what is off limits.' },
        { title: 'Drafts that sound like a robot', text: 'We load real samples of how you write, so edits get smaller each week.' },
        { title: 'Nobody checks the output', text: 'We teach a short review habit for names, numbers, dates, and anything a client will rely on.' },
      ],
    },
    steps: {
      heading: 'How an AI training session runs',
      items: [
        ['Pick the tasks', 'In the free first visit we choose one recurring task per role.'],
        ['Set up the accounts', 'Logins, shared workspace, and sharing settings are sorted before anyone practices.'],
        ['Practice on live work', 'Each person does the task with AI on their own computer while we coach.'],
        ['Leave with the materials', 'A cheat sheet per role, the templates, and the do-not-paste rules.'],
      ],
    },
    depth: {
      eyebrow: 'Group size',
      heading: 'Small groups at your desks beat a room with a projector',
      paragraphs: [
        'Watching a demo feels productive and rarely changes Monday morning. People keep a new habit when they have done it once, on their own machine, with their own file.',
        'That is why we train in small groups and bill by the hour rather than by the head. If your team is large, we run it by department so every exercise matches the job.',
      ],
      points: [
        'Works with the tool you already pay for',
        'Beginners and confident users can be split into separate hours',
        'Your managers see the policy before staff do',
        'Follow-up questions can be booked an hour at a time',
      ],
    },
    rates: { heading: 'AI training cost in San Diego', side: 'Your team practices while we coach. This is the rate for most training.', done: 'We build the templates and workspace for you, then walk the team through them.' },
    faqHeading: 'AI training questions',
    faqs: [
      { q: 'Is the rate per person or per hour?', a: 'Per hour, not per person. Side-by-side training is $50 an hour, or $90 for two hours. Tell us roughly how many people when you book, so we can plan the groups.' },
      { q: 'Where does the training happen?', a: 'At your workplace anywhere in San Diego County, or at our office at 1440 Columbia St for individuals and small teams.' },
      { q: 'Which AI tool do you teach?', a: 'The one your team will use: ChatGPT, Claude, Gemini, or Copilot. If you haven’t picked one, we help you choose in the free first visit.' },
      { q: 'Do people need any experience?', a: 'No. Each exercise starts from a task the person already knows how to do without AI.' },
      { q: 'Are there free AI classes in San Diego?', a: 'Yes. SCORE, the SBDC, and SDSU Global Campus all offer free options, and our guide to free AI training in San Diego lists them. Those are good for basics. We help when you want it applied to your own accounts and files.' },
    ],
    related: ['chatgpt-help', 'copilot-help'],
    guide: 'free-ai-training-san-diego',
    cta: 'Want your whole team using AI well?',
  },
  {
    slug: 'ai-agents',
    group: 'service',
    label: 'AI agent setup',
    blurb: 'Agents that do a defined job, with limits and a person in charge.',
    title: 'AI Agent Setup in San Diego | San Diego AI',
    description: 'AI agent setup in San Diego: we pick one job worth handing over, connect the tools, set limits and approvals, and test it on real work beside you.',
    service: 'AI agent setup',
    eyebrow: 'AI agents · San Diego',
    h1: 'AI agent setup for San Diego businesses.',
    lede: 'An agent is AI that takes steps in your tools instead of only answering. We help you give it one clear job, the right access, and a person who signs off.',
    bookHref: '/book?service=automate',
    bookLabel: 'Plan my first agent',
    panel: {
      title: 'Agent job card', context: 'Example · service company', heading: 'Job: prepare estimate follow-ups',
      rows: [
        { src: 'Can read', what: 'Sent estimates and the customer list', state: 'Allowed' },
        { src: 'Can write', what: 'Email drafts only', state: 'Allowed' },
        { src: 'Can send', what: 'Needs the owner', state: 'Blocked', ok: false },
      ],
    },
    problems: {
      heading: 'Is it a job for an AI agent?',
      intro: 'Plenty of things sold as agents should be a simple automation, or a saved prompt. We tell you which one you need.',
      items: [
        { title: 'Use a saved prompt', text: 'When a person starts the task each time and only wants a better first draft.' },
        { title: 'Use an automation', text: 'When the steps never change: this arrives, so do that. It is cheaper to run and easier to fix.' },
        { title: 'Use an agent', text: 'When the steps vary and need judgment, such as reading a messy request and deciding what is missing.' },
        { title: 'Good first agent jobs', text: 'Sorting an inbox into drafts, researching a lead before a call, or checking vendor invoices against orders.' },
        { title: 'Poor first agent jobs', text: 'Sending money, deleting records, or replying to clients without review.' },
        { title: 'Agents that already stalled', text: 'If yours loops, hangs, or asks for access it never gets, bring it in and we read the logs with you.' },
      ],
    },
    steps: {
      heading: 'How we set up an AI agent',
      items: [
        ['Write the job description', 'What it does, what done looks like, and when it must stop and ask.'],
        ['Give it the least access', 'Read-only first. Write access only where the job needs it.'],
        ['Run it on old work', 'We replay past cases where you already know the right answer.'],
        ['Go live with approvals', 'Drafts wait for a person. You loosen that later, if ever.'],
      ],
    },
    depth: {
      eyebrow: 'Control',
      heading: 'Decide what the agent can’t do before what it can',
      paragraphs: [
        'An agent reads whatever you point it at, and some of that comes from strangers. An email or web page can contain text written to steer it. Limits on access matter more than clever instructions.',
        'We set those limits with you in the room, so you know which accounts are connected and how to switch the agent off.',
      ],
      points: [
        'A separate login for the agent where the tool supports it',
        'Spending and run limits from the first day',
        'A log you can read without us',
        'One named person who owns it',
      ],
    },
    rates: { heading: 'AI agent setup cost in San Diego', side: 'You build it with us, so someone on your team can change it later.', done: 'We build, test, and hand it over running.' },
    faqHeading: 'AI agent questions',
    faqs: [
      { q: 'What is the difference between an AI agent and an automation?', a: 'An automation follows fixed steps every time. An agent is given a goal and decides the steps, within the limits you set. Many businesses need the automation first.' },
      { q: 'Which AI agents do you set up?', a: 'Agents in ChatGPT, Claude, Gemini, and Copilot, plus agent steps inside tools such as Zapier, Make, and n8n.' },
      { q: 'How long does a first agent take?', a: 'It depends on how many tools it touches and how clean the data is. We scope it in the free first visit and bill in one-hour blocks, so you can stop at any point.' },
      { q: 'What happens when it breaks?', a: 'Work we set up is covered by our 30-Day Fix Guarantee. After that you can book a repair or have ongoing care watch it.' },
    ],
    related: ['claude-help', 'chatgpt-help'],
    guide: 'ai-connector-not-working',
    cta: 'Have a job you’d like to hand to an agent?',
  },
  {
    slug: 'chatgpt-help',
    group: 'tool',
    label: 'ChatGPT help',
    blurb: 'Setup, projects, custom GPTs, connected apps, and team workspaces.',
    title: 'ChatGPT Help in San Diego, In Person | San Diego AI',
    description: 'In-person ChatGPT help in San Diego. Setup, custom GPTs, connected apps, team workspaces, and training on your own work. First visit free.',
    service: 'ChatGPT setup, support, and training',
    eyebrow: 'ChatGPT help · San Diego',
    h1: 'In-person ChatGPT help in San Diego.',
    lede: 'Bring the ChatGPT account you have. We fix what isn’t working, set it up around your business, and show you how to get answers you can use.',
    bookHref: '/book?service=improve',
    panel: {
      title: 'ChatGPT checkup', context: 'Example · small agency', heading: 'What we found in the first visit',
      rows: [
        { src: 'Custom instructions', what: 'Two sets that contradicted each other', state: 'Rewritten' },
        { src: 'Client files', what: 'Uploaded again in every chat', state: 'In a project' },
        { src: 'Former employee', what: 'Still in the workspace', state: 'To remove', ok: false },
      ],
    },
    problems: {
      heading: 'ChatGPT problems we help San Diego businesses fix',
      intro: 'ChatGPT changes often, and advice from last year may describe buttons that no longer exist. We work on your screen, as it looks today.',
      items: [
        { title: 'It ignores your instructions', text: 'Usually too many rules in too many places. We cut them down and put each one where it applies.' },
        { title: 'It makes things up', text: 'We point it at your documents, ask it to say when it doesn’t know, and add a check for facts that matter.' },
        { title: 'A connected app stopped working', text: 'Expired sign-ins, the wrong account, or missing permissions. We trace it and reconnect it.' },
        { title: 'You start over in every chat', text: 'Projects and saved instructions hold your background, files, and tone so you stop repeating them.' },
        { title: 'Your custom GPT gives weak answers', text: 'We clean up its source files and test it against questions you already know the answer to.' },
        { title: 'Work lives in personal accounts', text: 'We move the team to a shared workspace and settle who owns what.' },
      ],
    },
    steps: {
      heading: 'How a ChatGPT help session works',
      items: [
        ['Show us a real chat', 'Open one that disappointed you. It tells us more than a description.'],
        ['Fix the setup', 'Instructions, memory, projects, and connected apps, in that order.'],
        ['Redo the same task', 'We run it again and compare, so you can see what changed.'],
        ['Save what worked', 'It becomes a template you or your team can reuse.'],
      ],
    },
    depth: {
      eyebrow: 'Choosing a plan',
      heading: 'Personal or Business ChatGPT?',
      paragraphs: [
        'On personal plans, check the data controls: content can be used to improve the models unless you opt out. The Business plan is built for teams, with a shared workspace and an admin who can add and remove people.',
        'If two or more people use ChatGPT for company work, the shared workspace is usually the right home for it. We check your settings before moving anything.',
      ],
      points: [
        'We don’t sell ChatGPT or earn a commission on your plan',
        'You type your own passwords and approve each connection',
        'We are independent and not affiliated with OpenAI',
      ],
      source: [{ label: 'OpenAI’s plan comparison', href: 'https://chatgpt.com/pricing' }],
    },
    rates: { heading: 'ChatGPT help pricing', side: 'You drive, we coach. Best for learning and everyday problems.', done: 'We configure the workspace, projects, and custom GPTs for you.' },
    faqHeading: 'ChatGPT help questions',
    faqs: [
      { q: 'Can someone help me with ChatGPT in person in San Diego?', a: 'Yes. Meet us at 1440 Columbia St, by appointment, or have us come to your workplace in San Diego County. The first visit is free.' },
      { q: 'Do I need a paid ChatGPT plan?', a: 'Not to start. Bring the account you have. We only suggest paying when a feature you need requires it.' },
      { q: 'Can you connect ChatGPT to my email and files?', a: 'Usually, depending on your plan and the app. You approve each connection yourself, and we explain what ChatGPT will be able to see first.' },
      { q: 'Can you help with a business account lockout?', a: 'We can help you check sign-in methods and admin settings, and prepare what OpenAI support will ask for. Only OpenAI can restore an account it has closed.' },
    ],
    related: ['ai-training', 'claude-help'],
    guide: 'chatgpt-vs-claude-vs-gemini-vs-copilot',
    cta: 'Bring us your ChatGPT.',
  },
  {
    slug: 'claude-help',
    group: 'tool',
    label: 'Claude help',
    blurb: 'Projects, skills, connectors, MCP servers, and team accounts.',
    title: 'Claude Help in San Diego, In Person | San Diego AI',
    description: 'In-person Claude help in San Diego: projects, skills, connectors, MCP servers, and team setup on your own computer. First visit free, pay after.',
    service: 'Claude setup, support, and training',
    eyebrow: 'Claude help · San Diego',
    h1: 'In-person Claude help in San Diego.',
    lede: 'Claude can work with your files, apps, and documents once it is set up properly. We sit beside you and get connectors, projects, and skills doing real work.',
    bookHref: '/book?service=improve',
    panel: {
      title: 'Claude setup', context: 'Example · consulting firm', heading: 'From chat window to working setup',
      rows: [
        { src: 'Google Drive connector', what: 'Signed in with the wrong account', state: 'Reconnected' },
        { src: 'Proposal project', what: 'Past proposals and rate sheet added', state: 'Ready' },
        { src: 'Report skill', what: 'Company format, being tested', state: 'Testing', ok: false },
      ],
    },
    problems: {
      heading: 'What San Diego businesses bring us with Claude',
      intro: 'Most people use Claude as a chat box. The bigger gains come from the parts that take a little setup.',
      items: [
        { title: 'A connector won’t connect', text: 'We check the account, permissions, and any admin approval, then test it with a real request.' },
        { title: 'An MCP server fails', text: 'Config, paths, keys, and versions. We read the error with you and fix the cause.' },
        { title: 'Projects full of old files', text: 'Outdated documents give outdated answers. We cut a project down to sources you trust.' },
        { title: 'The same format, explained weekly', text: 'A skill can hold your steps and layout, so Claude follows them without a long prompt.' },
        { title: 'Claude Code on a new machine', text: 'Installation, sign-in, permissions, and a safe folder to work in, explained as we go.' },
        { title: 'A team account with no structure', text: 'Shared projects, clear ownership, and a tidy way to add and remove people.' },
      ],
    },
    steps: {
      heading: 'How a Claude help session works',
      items: [
        ['Pick one outcome', 'A weekly report, a proposal draft, a tidy folder. One thing.'],
        ['Connect what it needs', 'Only the apps and files that the task uses.'],
        ['Run it together', 'We watch where Claude guesses and replace the guess with a source.'],
        ['Make it repeatable', 'The result becomes a project or skill you can run again.'],
      ],
    },
    depth: {
      eyebrow: 'Projects, skills, connectors',
      heading: 'Three Claude features people mix up',
      paragraphs: [
        'A project holds background: files and instructions for one client or type of work. A skill holds a method: how to do a task your way. A connector gives access: it lets Claude reach an app such as Drive or Gmail.',
        'If Claude knows your business but does the task wrong, you need a skill. If it does the task well with the wrong facts, fix the project. If it can’t see the file at all, it’s the connector.',
      ],
      points: [
        'We are independent and not affiliated with Anthropic',
        'You approve every connector yourself',
        'Windows or Mac, at our office or yours',
      ],
      source: [{ label: 'Anthropic’s plan comparison', href: 'https://claude.com/pricing' }],
    },
    rates: { heading: 'Claude help pricing', side: 'You build it with us beside you, and keep the know-how.', done: 'We set up connectors, projects, and skills for you.' },
    faqHeading: 'Claude help questions',
    faqs: [
      { q: 'Do you help with Claude Code?', a: 'Yes, for installation, setup, permissions, and everyday use. Bring the computer you plan to run it on.' },
      { q: 'Can you fix a broken MCP server or connector?', a: 'Yes. Bring the error message and the logins for both sides.' },
      { q: 'Should I use Claude or ChatGPT?', a: 'It depends on your work and the apps you use. We can run one of your real tasks in both during a visit, and our comparison guide covers the differences.' },
      { q: 'Does Claude train on my business data?', a: 'Anthropic says its Team plan is not used for model training by default, while personal plans have a setting to opt out. We check that setting with you.' },
    ],
    related: ['ai-agents', 'chatgpt-help'],
    guide: 'chatgpt-vs-claude-vs-gemini-vs-copilot',
    cta: 'Bring us your Claude.',
  },
  {
    slug: 'gemini-help',
    group: 'tool',
    label: 'Gemini help',
    blurb: 'Gemini in Gmail, Docs, Sheets, and Drive for Workspace teams.',
    title: 'Gemini Help in San Diego for Workspace | San Diego AI',
    description: 'In-person Gemini help in San Diego for Google Workspace teams: Gmail, Docs, Sheets, Drive, Gems, and admin settings. First visit free, pay after.',
    service: 'Google Gemini setup, support, and training',
    eyebrow: 'Gemini help · San Diego',
    h1: 'Gemini help for San Diego businesses on Google Workspace.',
    lede: 'You may already be paying for Gemini inside Google Workspace. We turn on the right parts, tidy what it can see, and show your team where it saves time.',
    bookHref: '/book?service=improve',
    panel: {
      title: 'Workspace review', context: 'Example · property office', heading: 'Gemini across the suite',
      rows: [
        { src: 'Gmail', what: 'Thread summaries and reply drafts', state: 'In use' },
        { src: 'Sheets', what: 'Maintenance log sorted by type', state: 'In use' },
        { src: 'Drive', what: 'Old folders open to everyone', state: 'To tidy', ok: false },
      ],
    },
    problems: {
      heading: 'Gemini problems we fix in Google Workspace',
      intro: 'With Gemini the assistant is rarely the problem. The trouble is usually in the Workspace behind it: settings, sharing, and scattered files.',
      items: [
        { title: 'The Gemini button is missing', text: 'It can be the plan, an admin setting, or the wrong Google account in the browser. We check all three.' },
        { title: 'It can’t find your files', text: 'Work spread across personal drives is hard to search. We sort the shared drives that matter.' },
        { title: 'Answers cite the wrong version', text: 'Five copies of a price sheet produce five answers. We keep one and archive the rest.' },
        { title: 'Staff see too much', text: 'Gemini works within each person’s access, so loose sharing becomes easy to stumble on. We review it first.' },
        { title: 'Gems nobody uses', text: 'We build a few for real tasks, such as a listing description or a tenant reply.' },
        { title: 'Two Google accounts tangled', text: 'We separate personal and business use so the right data is in the right place.' },
      ],
    },
    steps: {
      heading: 'How a Gemini help session works',
      items: [
        ['Check plan and settings', 'What you pay for, what is on, and who has it.'],
        ['Review sharing', 'Which folders and files are open wider than you meant.'],
        ['Set up three tasks', 'One each in Gmail, Docs, and Sheets, using live work.'],
        ['Train the team', 'Short practice at each desk, on the tasks that person does.'],
      ],
    },
    depth: {
      eyebrow: 'Before you buy more',
      heading: 'Check your Workspace plan before paying for another AI',
      paragraphs: [
        'Gemini comes with many Google Workspace business plans, with features that vary by edition. If your company already lives in Gmail and Drive, learn what is included before adding a second subscription.',
        'Some teams still do better with a separate assistant for long writing or complex projects. We will say so if that’s you.',
      ],
      points: [
        'Your Workspace admin should be at the first visit, or reachable',
        'No change to sharing settings without your approval',
        'We are independent and not affiliated with Google',
      ],
      source: [{ label: 'Google Workspace plans', href: 'https://workspace.google.com/pricing' }],
    },
    rates: { heading: 'Gemini help pricing', side: 'Your admin and staff make the changes with us guiding.', done: 'We organize the setup and hand it back with notes.' },
    faqHeading: 'Gemini help questions',
    faqs: [
      { q: 'Do I already have Gemini?', a: 'If you use a Google Workspace business plan, quite possibly. Which features you get depends on your edition and admin settings. We check it in the free first visit.' },
      { q: 'Can Gemini see all of our files?', a: 'It works with what the signed-in person can already open. That is why we review sharing before rolling it out to a team.' },
      { q: 'Do you help with personal Gemini accounts?', a: 'Yes. Bring your laptop and phone, and the Google account you use.' },
      { q: 'Can you come to our office?', a: 'Yes, anywhere in San Diego County. Onsite is usually best when several people share files and inboxes.' },
    ],
    related: ['ai-training', 'ai-for-real-estate'],
    guide: 'chatgpt-vs-claude-vs-gemini-vs-copilot',
    cta: 'Get more from the Workspace you already pay for.',
  },
  {
    slug: 'copilot-help',
    group: 'tool',
    label: 'Microsoft Copilot help',
    blurb: 'Copilot in Outlook, Word, Excel, and Teams, with access sorted first.',
    title: 'Microsoft Copilot Help in San Diego | San Diego AI',
    description: 'Microsoft 365 Copilot help in San Diego: licensing, file access cleanup, and hands-on training in Outlook, Word, Excel, and Teams. First visit free.',
    service: 'Microsoft Copilot setup, support, and training',
    eyebrow: 'Copilot help · San Diego',
    h1: 'Microsoft Copilot help for San Diego offices.',
    lede: 'Copilot is only as good as the Microsoft 365 account behind it. We sort licenses and file access, then train your team inside the Office apps they use all day.',
    bookHref: '/book?service=improve&location=onsite',
    panel: {
      title: 'Copilot readiness', context: 'Example · insurance office', heading: 'Before switching it on',
      rows: [
        { src: 'Licenses', what: 'Who needs a paid seat and who doesn’t', state: 'Mapped' },
        { src: 'Outlook + Teams', what: 'Recaps and reply drafts practiced', state: 'Trained' },
        { src: 'SharePoint', what: 'HR folder shared with everyone', state: 'To lock', ok: false },
      ],
    },
    problems: {
      heading: 'Copilot problems we help San Diego offices solve',
      intro: 'Several products share the Copilot name, which is where much of the confusion starts.',
      items: [
        { title: 'Which Copilot do we have?', text: 'The chat included with Microsoft 365 business plans and the paid Copilot license do different things. We show you which is on.' },
        { title: 'It’s missing from Word or Excel', text: 'Usually the license, the app version, or the account signed in to Office.' },
        { title: 'It surfaced a private file', text: 'Copilot respects permissions, so the file was already shared too widely. We find those and close them.' },
        { title: 'Excel answers look wrong', text: 'It helps to have clean tables with clear headers. We fix one workbook with you as a pattern.' },
        { title: 'Meeting recaps are empty', text: 'Recaps depend on transcription being allowed. We check the policy and your consent habits.' },
        { title: 'Paid seats going unused', text: 'We match seats to the people whose work benefits and teach those people first.' },
      ],
    },
    steps: {
      heading: 'How Copilot setup works',
      items: [
        ['Confirm licensing', 'What you own, what each person needs, and what can wait.'],
        ['Review access', 'SharePoint, OneDrive, and Teams sharing, starting with HR and finance.'],
        ['Pilot with a few people', 'One task per app, on real documents.'],
        ['Roll out by role', 'Short sessions at each desk with a cheat sheet to keep.'],
      ],
    },
    depth: {
      eyebrow: 'Permissions first',
      heading: 'Copilot makes old sharing mistakes easy to find',
      paragraphs: [
        'A salary spreadsheet shared with the whole company five years ago stayed hidden because nobody knew to look. Ask Copilot about pay and it may turn up, because that person always had access.',
        'So we start with access, not prompts. If you have an IT provider, we work alongside them and leave tenant-wide changes in their hands.',
      ],
      points: [
        'An admin approves each permission change',
        'Your IT provider is welcome in the session',
        'We are independent and not affiliated with Microsoft',
      ],
    },
    rates: { heading: 'Copilot help pricing', side: 'Your admin makes the changes and staff practice, with us guiding.', done: 'We prepare the rollout plan, templates, and training material.' },
    faqHeading: 'Copilot help questions',
    faqs: [
      { q: 'Do we need to buy Copilot for everyone?', a: 'Rarely at the start. We suggest a small pilot with people who spend the most time in Outlook, Word, and Teams, then decide from what they use.' },
      { q: 'Will Copilot share confidential files?', a: 'It only draws on files a person can already open. The risk is files that were shared too widely, which is why we review access first.' },
      { q: 'Can you work with our IT company?', a: 'Yes. They usually control licenses and permissions. We focus on setup choices, workflows, and training.' },
      { q: 'Is Copilot better than ChatGPT for an office on Microsoft 365?', a: 'It is often the easier fit because it works inside your Office apps. For long writing or research some teams prefer another tool. Our comparison guide covers the trade-offs.' },
    ],
    related: ['ai-training', 'chatgpt-help'],
    guide: 'chatgpt-vs-claude-vs-gemini-vs-copilot',
    cta: 'Ready to put Copilot to work?',
  },
  {
    slug: 'ai-for-contractors',
    group: 'industry',
    label: 'AI for contractors and trades',
    blurb: 'Missed calls, estimates, and follow-ups for field crews.',
    title: 'AI for Contractors in San Diego | San Diego AI',
    description: 'AI help for San Diego contractors and trades: capture missed calls, turn job notes into estimate drafts, and follow up on bids. First visit free.',
    service: 'AI setup and automation for contractors',
    eyebrow: 'Contractors & trades · San Diego',
    h1: 'AI for San Diego contractors and trade shops.',
    lede: 'For electricians, plumbers, HVAC, roofers, and remodelers who do the office work at night. We set up AI to handle the first draft, and you approve what goes out.',
    bookHref: '/book?service=automate&location=onsite',
    bookLabel: 'Book a shop visit',
    panel: {
      title: 'Evening paperwork', context: 'Example · electrical contractor', heading: 'Truck notes → estimate draft',
      rows: [
        { src: 'Voice note', what: 'Panel swap, 200 amp, garage wall', state: 'Transcribed' },
        { src: 'Price sheet', what: 'Your labor and material rates', state: 'Matched' },
        { src: 'Estimate', what: 'Waiting for your review', state: 'Draft', ok: false },
      ],
    },
    problems: {
      heading: 'Where AI helps a contractor’s office',
      intro: 'We start with whichever of these costs you the most evenings.',
      items: [
        { title: 'Calls missed on the job', text: 'The caller gets a text back, the details are captured, and the job shows up in your list.' },
        { title: 'Estimates written at 9 pm', text: 'Voice notes and photos become a first-draft scope, using your own price sheet.' },
        { title: 'Bids nobody followed up', text: 'A polite reminder is drafted for each open estimate, ready for you to send.' },
        { title: 'Invoices waiting on job notes', text: 'Finished-job notes turn into a QuickBooks draft instead of a pile on the dash.' },
        { title: 'Supplier emails and change orders', text: 'Price changes and delivery dates get pulled out of long threads.' },
        { title: 'The same customer questions', text: 'Replies on scheduling, prep, and warranty, written once in your words.' },
      ],
    },
    steps: {
      heading: 'How we set up AI for a trade business',
      items: [
        ['Visit the shop', 'We look at the phone, the calendar, and how a job moves to paid.'],
        ['Pick one leak', 'Missed calls, slow estimates, or late invoices. One at a time.'],
        ['Build with your numbers', 'Your price sheet, your forms, and your way of talking to customers.'],
        ['Test on a past job', 'We compare the draft with the estimate you really sent.'],
      ],
    },
    depth: {
      eyebrow: 'Good to know in California',
      heading: 'Recording calls? Tell the caller first',
      paragraphs: [
        'Some AI phone tools record or transcribe calls. California is an all-party consent state for confidential calls, under Penal Code section 632, so the caller needs to know before recording starts.',
        'We set up the notice with the phone tool, and you confirm the wording with your attorney. Prices, licensed work, and permit answers always stay with you.',
      ],
      points: [
        'No estimate goes out without your approval',
        'Works with the phone and QuickBooks setup you have, where the vendor allows it',
        'Onsite at your shop or yard in San Diego County',
      ],
      source: [{ label: 'California Penal Code 632', href: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=632' }],
    },
    rates: { heading: 'AI pricing for contractors', side: 'You or your office manager learns to run it while we set it up.', done: 'We build it while you stay on the job.' },
    faqHeading: 'Contractor AI questions',
    faqs: [
      { q: 'Can AI write my estimates?', a: 'It can draft them from your notes and price sheet. You check scope, quantities, and price before anything goes to a customer.' },
      { q: 'Does it work with QuickBooks?', a: 'Usually, for drafting estimates and invoices. What is possible depends on your QuickBooks plan, and we check that before building.' },
      { q: 'I’m not a computer person. Is that a problem?', a: 'No. We set things up on the phone and computer you already use, and train whoever does the office work.' },
      { q: 'Do you come to the shop?', a: 'Yes, across San Diego County. Trade shops are where an onsite visit helps most, because we can see how calls and paperwork really move.' },
    ],
    related: ['ai-agents', 'ai-training'],
    guide: 'ai-consulting-cost-san-diego',
    cta: 'Which paperwork is eating your evenings?',
  },
  {
    slug: 'ai-for-law-firms',
    group: 'industry',
    label: 'AI for law firms',
    blurb: 'Confidentiality rules first, then intake, drafting, and admin.',
    title: 'AI for Law Firms in San Diego | San Diego AI',
    description: 'AI setup and training for San Diego law firms. We start with confidentiality, then set up intake, summaries, and admin work your attorneys review.',
    service: 'AI setup and training for law firms',
    eyebrow: 'Law firms · San Diego',
    h1: 'AI setup for San Diego law firms, confidentiality first.',
    lede: 'For solo attorneys and small firms who want the time savings without putting client information in the wrong place. We set the limits before we connect anything.',
    bookHref: '/book?service=improve&location=onsite',
    bookLabel: 'Book a firm visit',
    panel: {
      title: 'Matter-safe setup', context: 'Example · three-attorney firm', heading: 'Decided before the first prompt',
      rows: [
        { src: 'Firm account', what: 'Replaced three personal logins', state: 'Done' },
        { src: 'Admin tasks', what: 'Scheduling, billing notes, templates', state: 'Allowed' },
        { src: 'Client documents', what: 'Firm reviews vendor terms first', state: 'On hold', ok: false },
      ],
    },
    problems: {
      heading: 'AI tasks that suit a small law firm',
      intro: 'The safest early wins are in the business side of the practice, away from client confidences and legal judgment.',
      items: [
        { title: 'Intake that arrives complete', text: 'Web forms and calls become a consistent summary, with gaps flagged before the consult.' },
        { title: 'Plain-English client updates', text: 'Draft status emails in your firm’s voice, for an attorney to review and send.' },
        { title: 'Time entry cleanup', text: 'Rough notes turned into clear billing descriptions that you confirm.' },
        { title: 'Templates that stay current', text: 'Engagement letters and checklists organized so staff use the right version.' },
        { title: 'Internal know-how', text: 'Office procedures that a new assistant can ask questions of.' },
        { title: 'A written AI policy', text: 'A short first draft for the partners to edit: approved tools, off-limits data, and review steps.' },
      ],
    },
    steps: {
      heading: 'How we set up AI for a law firm',
      items: [
        ['Agree on boundaries', 'Partners decide which data and tasks are in bounds.'],
        ['Choose the account', 'We gather vendor terms on retention and training for you to review.'],
        ['Start with admin work', 'Prove the value on tasks with no client confidences.'],
        ['Train attorneys and staff', 'Including how to check citations, quotes, and facts every time.'],
      ],
    },
    depth: {
      eyebrow: 'State Bar guidance',
      heading: 'What California’s State Bar says about generative AI',
      paragraphs: [
        'The State Bar of California first approved practical guidance on generative AI in November 2023. It tells lawyers not to put confidential client information into a tool without adequate confidentiality and security protections, and to anonymize client details.',
        'It also ties AI use to existing duties such as competence, supervision, and communication. The guidance has continued to develop, so read the current version. We help with the technical setup. Your firm makes the ethics decisions.',
      ],
      points: [
        'We don’t give legal or ethics advice',
        'No client data is needed for the first visit',
        'You can have your IT provider join',
      ],
      source: [{ label: 'State Bar practical guidance (PDF)', href: 'https://www.calbar.ca.gov/sites/default/files/portals/0/documents/ethics/Generative-AI-Practical-Guidance.pdf' }],
    },
    rates: { heading: 'AI pricing for law firms', side: 'Attorneys and staff learn on their own tasks with us beside them.', done: 'We set up the workspace, templates, and intake flow for review.' },
    faqHeading: 'Law firm AI questions',
    faqs: [
      { q: 'Can lawyers in California use ChatGPT or Claude?', a: 'The State Bar’s guidance allows for generative AI use within a lawyer’s existing duties, including confidentiality and competence. Which tool and settings meet those duties is the firm’s decision.' },
      { q: 'Will you see client information?', a: 'You don’t need to show us any. We can set up and train with sample documents. Tell us about confidentiality requirements before we start.' },
      { q: 'Can AI do legal research?', a: 'Some tools can help, but general assistants can invent cases and quotes. An attorney must check every citation against the source.' },
      { q: 'Do you come to downtown law offices?', a: 'Yes. Our office is at 1440 Columbia St in San Diego, and we visit firms across the county.' },
    ],
    related: ['copilot-help', 'claude-help'],
    guide: 'ai-consulting-cost-san-diego',
    cta: 'Want to set AI rules your firm can live with?',
  },
  {
    slug: 'ai-for-real-estate',
    group: 'industry',
    label: 'AI for real estate',
    blurb: 'Listing copy, follow-up, and photo rules for agents and teams.',
    title: 'AI for Real Estate Agents in San Diego | San Diego AI',
    description: 'AI help for San Diego real estate agents: listing copy, buyer follow-up, transaction admin, and California’s altered-photo rules. First visit free.',
    service: 'AI setup and training for real estate agents',
    eyebrow: 'Real estate · San Diego',
    h1: 'AI for San Diego real estate agents and teams.',
    lede: 'Use AI for the writing and the chasing, and keep the relationships yourself. We set it up around your listings, your voice, and California’s photo disclosure rules.',
    bookHref: '/book?service=improve',
    panel: {
      title: 'New listing prep', context: 'Example · listing agent', heading: 'Walkthrough notes → launch drafts',
      rows: [
        { src: 'Listing description', what: 'From your notes, in your voice', state: 'Drafted' },
        { src: 'Open house follow-up', what: 'One message per visitor', state: 'Drafted' },
        { src: 'Virtually staged photo', what: 'Disclosure and original needed', state: 'Check', ok: false },
      ],
    },
    problems: {
      heading: 'Where AI helps San Diego agents',
      intro: 'Agents usually have the tools already. What’s missing is a setup that sounds like them and gets used on a busy week.',
      items: [
        { title: 'Listing copy that sounds generic', text: 'We load your past descriptions and walkthrough notes, so drafts describe this house.' },
        { title: 'Open house leads going cold', text: 'Sign-in sheets become personal follow-up drafts the same evening.' },
        { title: 'Long inspection reports', text: 'A plain summary to prepare from. The full report and the inspector remain the authority.' },
        { title: 'Transaction dates in five places', text: 'Dates pulled into one checklist, for you or your coordinator to verify.' },
        { title: 'Past clients you meant to call', text: 'A short weekly list with a reason to reach out to each one.' },
        { title: 'Neighborhood pages from a template', text: 'We build them from your own market knowledge instead of recycled copy.' },
      ],
    },
    steps: {
      heading: 'How we set up AI for an agent or team',
      items: [
        ['Bring one live listing', 'Notes, photos, and how you would describe it to a friend.'],
        ['Build your voice', 'Past listings and emails become the sample AI writes from.'],
        ['Set the checks', 'Fair housing wording, facts, and photo disclosures before publishing.'],
        ['Save it as a routine', 'The next listing starts from a template instead of a blank page.'],
      ],
    },
    depth: {
      eyebrow: 'California AB 723',
      heading: 'Altered listing photos now need a disclosure',
      paragraphs: [
        'Since January 1, 2026, California has required agents to disclose digitally altered listing images and give access to the originals. AB 723 covers edits that add, remove, or change parts of the property, including edits made with AI. Virtual staging is the everyday example.',
        'CRMLS has a matching rule, 11.5.2. Check the current wording with your broker and your MLS. We help you build the step into your listing routine so it isn’t missed.',
      ],
      points: [
        'Keep the original next to every edited photo',
        'Label altered images before they are uploaded',
        'Your broker has the final word on compliance',
      ],
      source: [
        { label: 'AB 723 bill text', href: 'https://legiscan.com/CA/text/AB723/' },
        { label: 'CRMLS questions and answers', href: 'https://kb.crmls.org/knowledgebase/californias-altered-image-law-ca-ab-723-faqs/' },
      ],
    },
    rates: { heading: 'AI pricing for real estate agents', side: 'You learn to run your own listing routine. Two hours covers a lot.', done: 'We build the templates and follow-up flow for you or your team.' },
    faqHeading: 'Real estate AI questions',
    faqs: [
      { q: 'Can AI write my listing descriptions?', a: 'It can write a strong first draft from your notes. You check every fact and the fair housing wording before it goes on the MLS.' },
      { q: 'Do I have to disclose virtual staging in California?', a: 'Under AB 723, images that are digitally altered to add, remove, or change elements of the property need a disclosure and access to the original. Confirm how your MLS wants it shown.' },
      { q: 'Will it work with my CRM?', a: 'Often. It depends on whether your CRM allows connections on your plan. We check that before building anything.' },
      { q: 'Can you train my whole team?', a: 'Yes, at your office. We set up a shared voice guide and templates, then practice on live listings.' },
    ],
    related: ['ai-training', 'chatgpt-help'],
    guide: 'chatgpt-vs-claude-vs-gemini-vs-copilot',
    cta: 'Want your next listing to be easier?',
  },
];

export const landingBySlug = (slug: string) => landingPages.find((p) => p.slug === slug);
export const landingByGroup = (group: LandingGroup) => landingPages.filter((p) => p.group === group);
