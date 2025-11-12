// Fix: Import Dispatch and SetStateAction from react
import type { Dispatch, SetStateAction } from 'react';

export enum Page {
    Auth = 'auth',
    Dashboard = 'dashboard',
    Profile = 'profile',
    Matching = 'matching',
    Roadmap = 'roadmap',
}

export interface UserProfile {
    fullName: string;
    email: string;
    cgpa?: string;
    graduationYear?: string;
    degree?: string;
    branch?: string;
    university?: string;
    skills: string[];
    internships: Experience[];
    certificates: Certificate[];
    resumeFileName?: string;
    preferredLocation?: string;
}

export interface Experience {
    id: number;
    title: string;
    company: string;
    duration: string;
}

export interface Certificate {
    id: number;
    name: string;
    issuingOrganization: string;
}

export interface Job {
    id: number;
    title: string;
    company: string;
    matchScore: number;
    status: 'Eligible' | 'Partial Match';
    skillsMatch: number;
    keyRequirements: string[];
    salary: string;
    location: string;
    experience: string;
    minCGPA: number;
    gaps?: string[];
    isSaved?: boolean;
}

export interface Company {
    id: number;
    name: string;
    logo: string; // URL to logo
}

export interface GapAnalysis {
    requiredSkills: string[];
    userSkills: string[];
    gapSkills: string[];
}

export interface Resource {
    title: string;
    url: string;
}

export interface RoadmapMilestone {
    title: string;
    description: string;
    resources: Resource[];
    completed: boolean;
}

export interface Roadmap {
    targetRole: string;
    targetCompany?: string;
    timeline: number;
    startDate: string; // ISO date string
    weeks: {
        week: number;
        title: string;
        milestones: RoadmapMilestone[];
    }[];
}

export interface Question {
    question: string;
    options: string[];
    correctAnswer: string;
}

export interface MockInterviewQuestion {
    question: string;
    answer?: string;
}

export interface InterviewFeedback {
    overallSummary: string;
    strengths: string[];
    areasForImprovement: string[];
}


export interface ProgressRecord {
    date: string; // YYYY-MM-DD
    milestonesCompleted: number;
}


export interface AppContextType {
    userProfile: UserProfile;
    // Fix: Replace React.Dispatch and React.SetStateAction with imported types
    setUserProfile: Dispatch<SetStateAction<UserProfile>>;
    jobs: Job[];
    roadmap: Roadmap | null;
    // Fix: Replace React.Dispatch and React.SetStateAction with imported types
    setRoadmap: Dispatch<SetStateAction<Roadmap | null>>;
    navigateTo: (page: Page) => void;
    savedJobs: Job[];
    setSavedJobs: Dispatch<SetStateAction<Job[]>>;
    pendingRoadmapGaps: string[] | null;
    setPendingRoadmapGaps: Dispatch<SetStateAction<string[] | null>>;
    progressHistory: ProgressRecord[];
    setProgressHistory: Dispatch<SetStateAction<ProgressRecord[]>>;
}