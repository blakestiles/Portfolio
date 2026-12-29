type ProjectCategory = 'ai' | 'fullstack' | 'research';

/** Only what the résumé, the public repository or the paper of the project says. Without that, leave the case study out. */
export interface CaseStudy {
  problem: string;
  built: string[];
  /** replaces the project's own paragraph, which says the same */
  result?: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  detail: string;
  category: ProjectCategory;
  tags: string[];
  /**
   * A real recording or picture for the project's screen, in public/: it replaces the drawing
   * in the 3D gallery, the grid and the case study. Landscape, about 16:10.
   */
  media?: { kind: 'video' | 'image'; src: string; alt: string };
  caseStudy?: CaseStudy;
  links: { live?: string; code?: string; paper?: string };
  featured?: number;
  badge?: 'YC';
}

export const projects: Project[] = [
  {
    id: 'safarai',
    title: 'SafarAI – Competitive Intelligence Platform',
    summary: 'Competitive intelligence pipeline that turns 50+ sources into executive briefings.',
    detail: 'Shipped at Y Combinator, San Francisco. Engineered a competitive intelligence pipeline ingesting 50+ sources of tourism, partnerships, funding, and campaigns using web and PDF extraction. Built hash-based change detection and structured LLM classification to auto-generate executive briefings, reducing manual monitoring effort by 80%.',
    category: 'ai',
    tags: ['FastAPI', 'MongoDB', 'LangChain', 'Firecrawl', 'Reducto', 'Resend'],
    caseStudy: {
      problem: 'Tourism executives need daily competitive intelligence briefings, and analysts have to monitor competitor partnerships and deals.',
      built: [
        'Each active source is crawled with Firecrawl, then up to three links that match relevant keywords are followed.',
        'Page content is hashed with SHA-256 and compared with the last run, so only new or updated pages move on.',
        'A language model sorts what changed into types such as partnership, funding or campaign, and scores its business impact and its own confidence.',
        'The findings become an executive brief, stored in MongoDB, with email delivery through Resend.',
      ],
    },
    links: { code: 'https://github.com/blakestiles/SafarAI' },
    featured: 2,
    badge: 'YC',
  },
  {
    id: 'synapse',
    title: 'Synapse AI – AI Knowledge Mesh',
    summary: 'AI-powered Organizational Intelligence Platform integrating Slack, GitHub, and Notion.',
    detail: 'Shipped at Y Combinator, San Francisco. Selected from 2,000+ applicants (Top 5%) to build an AI-powered Organizational Intelligence Platform integrating Slack, GitHub, and Notion. Collaborated with mentors from Anthropic & AWS.',
    category: 'ai',
    tags: ['Next.js', 'OpenAI Embeddings', 'MongoDB', 'Vercel', 'Slack API', 'GitHub API'],
    caseStudy: {
      problem: 'Unify data from several sources into one searchable knowledge base.',
      built: [
        'Connectors bring in Slack messages, GitHub pull requests and issues, and Notion pages.',
        'Documents are split at sentence boundaries into chunks that aim for 600 to 800 characters, and a content hash catches duplicates.',
        'Search ranks results by keyword relevance (BM25), along with typo-tolerant matching, how close the words are, phrases and how recent a document is.',
        'An interactive graph shows how insights, topics and people connect.',
      ],
    },
    links: { code: 'https://github.com/blakestiles/YC-Vibecon-Synapse' },
    featured: 1,
    badge: 'YC',
  },
  {
    id: 'summarizer',
    title: 'Cloud Document Summarizer',
    summary: 'AI summarizer for PDFs, Word docs, and Slides with semantic Q&A search.',
    detail: 'AI summarizer for PDFs, Word docs, and Slides across Google Drive, OneDrive, and AWS S3, condensing 500+ pages with semantic Q&A search. Fault-tolerant SaaS on AWS Lambda + Kubernetes, reducing response delay by 40%.',
    category: 'fullstack',
    tags: ['React', 'Node.js', 'AWS Lambda', 'GraphQL', 'LangChain', 'Kubernetes'],
    caseStudy: {
      problem: 'Condense long PDFs, Word docs and slides kept across Google Drive, OneDrive and AWS S3, and make them searchable by question.',
      built: [
        'PDFs, Word docs and slides come in from Google Drive, OneDrive and AWS S3.',
        'An AI summarizer condenses 500+ pages.',
        'Semantic Q&A search answers questions about the documents.',
        'It runs as a fault-tolerant service on AWS Lambda and Kubernetes.',
      ],
      result: 'Response delay reduced by 40%.',
    },
    links: { code: 'https://github.com/blakestiles/StudySphere_v1.0' },
    featured: 3,
  },
  {
    id: 'stock',
    title: 'Stock Price Prediction using ML',
    summary: 'LSTM-based model that outperformed ARIMA by 10% accuracy.',
    detail: 'LSTM-based model that outperformed ARIMA by 10% accuracy, leveraging 1.2M+ historical market records spanning five years. Integrated economic indicators for improved financial forecasting.',
    category: 'research',
    tags: ['Python', 'LSTM', 'TensorFlow', 'Pandas', 'NumPy', 'Matplotlib'],
    caseStudy: {
      problem: 'Forecast stock prices from past market records more accurately than an ARIMA model.',
      built: [
        'An LSTM model learns from 1.2M+ historical market records spanning five years.',
        'Economic indicators are added to the market records to improve the forecasts.',
        'It is written in Python with TensorFlow, Pandas, NumPy and Matplotlib.',
      ],
      result: 'The LSTM model outperformed ARIMA by 10% accuracy. The work was published in IJSREM in 2022.',
    },
    links: { paper: 'https://ijsrem.com/download/stock-price-prediction-using-machine-learning-an-unprecedented-approach/' },
    featured: 4,
  },
  {
    id: 'gnotify',
    title: 'G-Notify – Personalized Mass Emailer',
    summary: 'Automated delivery of 10,000+ personalized emails daily using Gmail API and Cron Jobs.',
    detail: 'Automated delivery of 10,000+ personalized emails daily with a 98% success rate using Gmail API and Cron Jobs. Boosted client campaign reach through segmented, template-driven communication.',
    category: 'fullstack',
    tags: ['Python', 'Flask', 'Gmail API', 'Email Automation', 'Cron Jobs'],
    caseStudy: {
      problem: 'The default Gmail client does not send HTML emails, and organizations need an inexpensive way to send personalized ones to many people.',
      built: [
        'Users give access to their Gmail account with Google OAuth, and emails go out through the Gmail API.',
        'Emails are built from Handlebars templates, picked from a list of open-source ones or uploaded by the user.',
        'Assets for the emails are kept in cloud storage and served through a CDN.',
        'Cron jobs automate the daily sending, and sent emails can be tracked.',
      ],
      result: '10,000+ personalized emails delivered daily with a 98% success rate. The work was published in IRJMETS in 2023.',
    },
    links: { paper: 'https://www.irjmets.com/uploadedfiles/paper//issue_6_june_2023/42238/final/fin_irjmets1687027562.pdf' },
    featured: 5,
  },
];

export const featuredProjects = projects
  .filter(p => p.featured !== undefined)
  .sort((a, b) => a.featured! - b.featured!);
