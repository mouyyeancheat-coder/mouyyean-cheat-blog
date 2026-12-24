export const CV_PDF_URL =
  '/assets/aistudio/Cheat_Mouyyean___CV___Portfolio_f560ab76.pdf';

export const DEFAULT_CV_PROFILE = {
  name: 'Cheat Mouyyean',
  role: 'Student in Digital Economy',
  bio: 'Motivated Digital Economy student with experience in marketing, graphic design, and content planning. Passionate about creating engaging digital content, building brand awareness, and contributing to creative marketing campaigns.',
  phone: '0968400054',
  email: 'mouyyeancheat@gmail.com',
  address: 'St.228, Songkat Boeng Salang, Khan Toul Kouk, Phnom Penh, Cambodia',
  location: 'Phnom Penh, Cambodia',
  linkedin_url: 'https://linkedin.com/in/mouyyean-cheat',
  linkedin_label: 'linkedin.com/in/mouyyean-cheat',
  footer_note: 'Authorized for employment in Cambodia',
  references_note: 'References available upon request',
};

export const DEFAULT_CV_SECTIONS = [
  {
    id: 'default-contact',
    key: 'contact',
    title: 'Contact',
    icon: 'contact',
    position: 1,
    is_visible: true,
    items: [
      {
        id: 'default-contact-phone',
        label: 'Phone',
        value: '0968400054',
        subtitle: '',
        url: 'tel:0968400054',
        position: 1,
      },
      {
        id: 'default-contact-email',
        label: 'Email',
        value: 'mouyyeancheat@gmail.com',
        subtitle: '',
        url: 'mailto:mouyyeancheat@gmail.com',
        position: 2,
      },
      {
        id: 'default-contact-address',
        label: 'Address',
        value: 'St.228, Songkat Boeng Salang, Khan Toul Kouk, Phnom Penh, Cambodia',
        subtitle: '',
        url: '',
        position: 3,
      },
      {
        id: 'default-contact-linkedin',
        label: 'LinkedIn',
        value: 'linkedin.com/in/mouyyean-cheat',
        subtitle: '',
        url: 'https://linkedin.com/in/mouyyean-cheat',
        position: 4,
      },
    ],
  },
  {
    id: 'default-experience',
    key: 'experience',
    title: 'Professional Experience',
    icon: 'briefcase',
    position: 2,
    is_visible: true,
    items: [
      {
        id: 'default-exp-smks',
        label: '2026 – Present',
        value: 'Graphic Designer & Content Planner',
        subtitle:
          'SMKS Standard Co., Ltd.\n• Create high-quality marketing materials and engaging social media content across platforms.\n• Assist with creative content planning and strategic branding campaigns to drive traffic.\n• Support digital marketing activities, researching market trends and analyzing user engagement.',
        url: '',
        position: 1,
      },
      {
        id: 'default-exp-aiesec',
        label: 'January 2026 – June 2026',
        value: 'Marketing and Communications Member',
        subtitle:
          'AIESEC in Cambodia (Wat Phnom)\n• Participated in team meetings to plan upcoming marketing strategies and brand position.\n• Designed engaging visual and written content for social media to increase brand visibility on campus.\n• Collaborated with the team to implement promotional campaigns for campus events and workshops.',
        url: '',
        position: 2,
      },
    ],
  },
  {
    id: 'default-education',
    key: 'education',
    title: 'Education',
    icon: 'graduation-cap',
    position: 3,
    is_visible: true,
    items: [
      {
        id: 'default-edu-num',
        label: 'Present 2026',
        value: "Studying Bachelor's Degree of Digital Economy",
        subtitle:
          'National University of Management International Campus\nFocusing on digital business models, e-commerce platforms, data analysis, and creative marketing strategies in the digital era.',
        url: '',
        position: 1,
      },
      {
        id: 'default-edu-ace',
        label: 'Present 2026',
        value: 'Studying English',
        subtitle:
          'Australian Centre for Education\nStrengthening professional communication and academic writing skills.',
        url: '',
        position: 2,
      },
      {
        id: 'default-edu-hs',
        label: '2023',
        value: 'Successfully completed and graduated',
        subtitle:
          "Hunsen S'ang High School\nCompleted high school studies with focus on general education curriculum.",
        url: '',
        position: 3,
      },
    ],
  },
  {
    id: 'default-skills',
    key: 'skills',
    title: 'Skills & Expertise',
    icon: 'award',
    position: 4,
    is_visible: true,
    items: [
      {
        id: 'default-skill-tools',
        label: 'Tools',
        value: 'Microsoft Office · CapCut & Canva',
        subtitle: '',
        url: '',
        position: 1,
      },
      {
        id: 'default-skill-digital',
        label: 'Digital',
        value: 'Social Media Management · Content Planning',
        subtitle: '',
        url: '',
        position: 2,
      },
      {
        id: 'default-skill-soft',
        label: 'Soft Skills',
        value: 'Communication · Problem Solving & Responsibility · Teamwork · Creativity',
        subtitle: '',
        url: '',
        position: 3,
      },
    ],
  },
  {
    id: 'default-languages',
    key: 'languages',
    title: 'Languages',
    icon: 'languages',
    position: 5,
    is_visible: true,
    items: [
      {
        id: 'default-lang-kh',
        label: 'Khmer',
        value: 'Mother tongue',
        subtitle: '',
        url: '',
        position: 1,
      },
      {
        id: 'default-lang-en',
        label: 'English',
        value: 'B2 Level',
        subtitle: '',
        url: '',
        position: 2,
      },
    ],
  },
];
