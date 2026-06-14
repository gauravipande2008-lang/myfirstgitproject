import {
  Award,
  BadgeCheck,
  BrainCircuit,
  BriefcaseBusiness,
  Code2,
  Database,
  FileCode2,
  Github,
  Globe2,
  GraduationCap,
  Laptop,
  Layout,
  Mail,
  MapPin,
  Medal,
  Network,
  Rocket,
  Sparkles,
  TerminalSquare,
  Trophy,
  Users,
} from 'lucide-react';

export const navItems = [
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

export const skills = [
  { name: 'C Programming', icon: TerminalSquare },
  { name: 'C++', icon: Code2 },
  { name: 'Python', icon: FileCode2 },
  { name: 'Java', icon: Laptop },
  { name: 'HTML', icon: Layout },
  { name: 'CSS', icon: Sparkles },
  { name: 'JavaScript', icon: Globe2 },
  { name: 'Database Management', icon: Database },
  { name: 'Git & GitHub', icon: Github },
  { name: 'Problem Solving', icon: BrainCircuit },
];

export const certifications = [
  {
    provider: 'LinkedIn Learning',
    title: 'Web Development Foundations',
    status: 'Planned',
    icon: BadgeCheck,
  },
  {
    provider: 'HackerRank',
    title: 'Problem Solving Certificate',
    status: 'Upcoming',
    icon: Medal,
  },
  {
    provider: 'Coursera',
    title: 'Python for Everybody',
    status: 'Future Goal',
    icon: Award,
  },
];

export const projects = [
  {
    title: 'Student Management System',
    description:
      'A structured desktop or web app concept for managing student records, attendance, courses, and academic reports.',
    tech: ['Java', 'Database', 'OOP'],
    github: 'https://github.com/',
    demo: '#',
  },
  {
    title: 'Personal Portfolio Website',
    description:
      'A responsive portfolio showcasing education, technical skills, certifications, projects, achievements, and contact details.',
    tech: ['React', 'Tailwind CSS', 'Framer Motion'],
    github: 'https://github.com/',
    demo: '#',
  },
  {
    title: 'AI Resume Builder',
    description:
      'A smart resume builder idea that helps students generate clear, role-focused resumes using guided prompts and AI assistance.',
    tech: ['Python', 'AI', 'Web App'],
    github: 'https://github.com/',
    demo: '#',
  },
  {
    title: 'Weather App',
    description:
      'A clean weather dashboard concept that displays current conditions, forecasts, location search, and simple visual summaries.',
    tech: ['JavaScript', 'API', 'CSS'],
    github: 'https://github.com/',
    demo: '#',
  },
];

export const achievements = [
  { title: 'Certifications', detail: 'Building a verified learning record across programming and web development.', icon: Award },
  { title: 'Workshops', detail: 'Participates in practical technical sessions to improve hands-on skills.', icon: Users },
  { title: 'Hackathons', detail: 'Interested in collaborative problem solving and rapid project building.', icon: Trophy },
  { title: 'Technical Events', detail: 'Actively explores coding contests, seminars, and campus technology programs.', icon: Rocket },
];

export const contactLinks = [
  { label: 'Email', value: 'gauravi.pande@example.com', href: 'mailto:gauravi.pande@example.com', icon: Mail },
  { label: 'LinkedIn', value: 'linkedin.com/in/gauravipande', href: 'https://www.linkedin.com/', icon: Network },
  { label: 'GitHub', value: 'github.com/gauravipande', href: 'https://github.com/', icon: Github },
  { label: 'Nanded, Maharashtra', value: 'GTMC Vishnupuri', href: '#education', icon: MapPin },
];

export const stats = [
  { label: 'Course', value: 'Computer Engineering' },
  { label: 'Focus', value: 'Software Development' },
  { label: 'College', value: 'GTMC Nanded' },
];

export const educationHighlights = [
  'Diploma in Computer Engineering',
  'GTMC, Vishnupuri, Nanded',
  'Current semester: Update with latest semester',
  'Academic achievements: Add marks, rank, awards, or notable activities',
];

export const heroBadges = ['Programming', 'Web Development', 'AI', 'Technology'];

export const profileSummary = {
  name: 'Gauravi Pande',
  role: 'Aspiring Software Developer | Computer Engineering Student',
  college: 'GTMC (Gramin Technical and Management Campus), Vishnupuri, Nanded',
  icon: BriefcaseBusiness,
  graduationIcon: GraduationCap,
};
