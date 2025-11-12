import type { UserProfile, Job, Company } from './types';

export const MOCK_USER_PROFILE: UserProfile = {
    fullName: '',
    email: '',
    skills: ['Java', 'SQL'],
    internships: [],
    certificates: [],
};

export const MOCK_JOBS: Job[] = [
    {
        id: 1,
        title: 'Software Analyst',
        company: 'Capgemini',
        matchScore: 100,
        status: 'Eligible',
        skillsMatch: 100,
        keyRequirements: ['Java', 'Python'],
        salary: '₹3.3L-₹4.5L',
        location: 'Bangalore, India',
        experience: '0-2 years',
        minCGPA: 6,
    },
    {
        id: 2,
        title: 'Software Engineer',
        company: 'Mindtree',
        matchScore: 100,
        status: 'Partial Match',
        skillsMatch: 100,
        keyRequirements: ['Java', 'Python'],
        salary: '₹3.3L-₹4.5L',
        location: 'Bangalore, India',
        experience: '0-2 years',
        minCGPA: 6,
        gaps: ['Unable to analyze match at this time']
    },
    {
        id: 3,
        title: 'Associate Software Engineer',
        company: 'Accenture',
        matchScore: 67,
        status: 'Eligible',
        skillsMatch: 67,
        keyRequirements: ['Java', 'SQL', 'Python'],
        salary: '₹3.8L-₹5L',
        location: 'Mumbai, India',
        experience: '0-2 years',
        minCGPA: 6,
    },
    {
        id: 4,
        title: 'Junior Software Engineer',
        company: 'L&T Infotech',
        matchScore: 67,
        status: 'Partial Match',
        skillsMatch: 67,
        keyRequirements: ['Java', 'Python', 'SQL'],
        salary: '₹3.8L-₹5L',
        location: 'Mumbai, India',
        experience: '0-2 years',
        minCGPA: 6,
        gaps: ['Unable to analyze match at this time']
    },
    {
        id: 5,
        title: 'Trainee Software Engineer',
        company: 'Mphasis',
        matchScore: 67,
        status: 'Partial Match',
        skillsMatch: 67,
        keyRequirements: ['Java', 'SQL'],
        salary: '₹3.2L-₹4.8L',
        location: 'Pune, India',
        experience: '0-1 years',
        minCGPA: 6.5,
    }
];

export const MOCK_COMPANIES: Company[] = [
    { id: 1, name: 'Google', logo: 'https://logo.clearbit.com/google.com' },
    { id: 2, name: 'Microsoft', logo: 'https://logo.clearbit.com/microsoft.com' },
    { id: 3, name: 'Amazon', logo: 'https://logo.clearbit.com/amazon.com' },
    { id: 4, name: 'Cognizant', logo: 'https://logo.clearbit.com/cognizant.com' },
    { id: 5, name: 'Accenture', logo: 'https://logo.clearbit.com/accenture.com' },
    { id: 6, name: 'Capgemini', logo: 'https://logo.clearbit.com/capgemini.com' },
    { id: 7, name: 'Tata Consultancy Services', logo: 'https://logo.clearbit.com/tcs.com' },
    { id: 8, name: 'Infosys', logo: 'https://logo.clearbit.com/infosys.com' },
    { id: 9, name: 'Wipro', logo: 'https://logo.clearbit.com/wipro.com' },
    { id: 10, name: 'HCL Technologies', logo: 'https://logo.clearbit.com/hcltech.com' },
    { id: 11, name: 'Reliance Industries', logo: 'https://logo.clearbit.com/ril.com' },
    { id: 12, name: 'Flipkart', logo: 'https://logo.clearbit.com/flipkart.com' },
];

export const DEGREES = [
    'Bachelor of Technology (B.Tech)', 
    'Bachelor of Engineering (B.E.)',
    'Bachelor of Science (B.Sc)',
    'Bachelor of Computer Applications (BCA)',
    'Master of Technology (M.Tech)',
    'Master of Engineering (M.E.)',
    'Master of Science (M.Sc)',
    'Master of Computer Applications (MCA)',
    'Bachelor of Business Administration (BBA)',
    'Master of Business Administration (MBA)',
    'Diploma in Engineering'
];

export const BRANCHES = [
    'Computer Science and Engineering',
    'Information Technology',
    'Electronics and Communication Engineering',
    'Electrical and Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Artificial Intelligence and Data Science',
    'Artificial Intelligence and Machine Learning',
    'Cyber Security',
    'Software Engineering',
    'Mathematics and Computing',
    'Physics',
    'Chemistry',
    'Finance',
    'Marketing',
    'Human Resources'
];