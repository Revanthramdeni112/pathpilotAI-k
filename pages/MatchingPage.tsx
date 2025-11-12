import React, { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import type { Job, Company, GapAnalysis } from '../types';
import { Page } from '../types';
import { MOCK_COMPANIES } from '../constants';
import { getAISuggestions, performGapAnalysis } from '../services/geminiService';

const JobCard: React.FC<{ job: Job, onSaveToggle: (job: Job) => void }> = ({ job, onSaveToggle }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    
    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-start justify-between">
                <div className="flex-grow">
                    <h3 className="font-semibold text-lg">{job.company}</h3>
                    <p className="text-gray-600">{job.title}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${job.status === 'Eligible' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{job.status}</span>
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">{job.skillsMatch}% Skills Match</span>
                    </div>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                    <p className="text-2xl font-bold text-gray-800">{job.matchScore}</p>
                    <p className="text-sm text-gray-500">Match Score</p>
                </div>
            </div>

            <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-500">Key Requirements</h4>
                <div className="flex flex-wrap gap-2 mt-1">
                    {(job.keyRequirements || []).map(skill => <span key={skill} className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">{skill}</span>)}
                </div>
            </div>
            
            {job.gaps && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <h5 className="font-semibold text-sm text-blue-800">AI Analysis</h5>
                    <p className="text-sm text-blue-700">Gaps: {job.gaps.join(', ')}</p>
                </div>
            )}
            
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button onClick={() => setIsExpanded(!isExpanded)} className="flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-50">
                    {isExpanded ? 'Hide Details' : 'Show Details'}
                </button>
                 <button onClick={() => onSaveToggle(job)} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center justify-center gap-2">
                    {job.isSaved ? <BookmarkCheckIcon /> : <BookmarkIcon />}
                    {job.isSaved ? 'Saved' : 'Save Match'}
                </button>
            </div>
            
            {isExpanded && (
                 <div className="mt-4 border-t pt-4 grid grid-cols-2 gap-4 text-sm">
                    <div><span className="font-medium text-gray-500">Salary: </span><span className="text-gray-800">{job.salary}</span></div>
                    <div><span className="font-medium text-gray-500">Location: </span><span className="text-gray-800">{job.location}</span></div>
                    <div><span className="font-medium text-gray-500">Experience: </span><span className="text-gray-800">{job.experience}</span></div>
                    <div><span className="font-medium text-gray-500">Min CGPA: </span><span className="text-gray-800">{job.minCGPA}</span></div>
                </div>
            )}
        </div>
    );
};


const MatchingPage: React.FC = () => {
    const { userProfile, savedJobs, setSavedJobs, setPendingRoadmapGaps, navigateTo } = useAppContext();
    const [activeTab, setActiveTab] = useState<'AI Suggestions' | 'Browse Companies' | 'Gap Analysis' | 'Saved Matches'>('AI Suggestions');
    
    // AI Suggestions state
    const [suggestions, setSuggestions] = useState<Job[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(true);

    // Browse Companies state
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

    // Gap Analysis state
    const [targetRole, setTargetRole] = useState('Software Engineer');
    const [analysis, setAnalysis] = useState<GapAnalysis | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        if (activeTab === 'AI Suggestions') {
            const fetchSuggestions = async () => {
                setIsLoadingSuggestions(true);
                const result = await getAISuggestions(userProfile);
                setSuggestions(result || []);
                setIsLoadingSuggestions(false);
            };
            fetchSuggestions();
        }
    }, [userProfile, activeTab]);

    const handleSaveToggle = (jobToToggle: Job) => {
        const isAlreadySaved = savedJobs.some(job => job.id === jobToToggle.id);
        if (isAlreadySaved) {
            setSavedJobs(prev => prev.filter(job => job.id !== jobToToggle.id));
        } else {
            setSavedJobs(prev => [...prev, { ...jobToToggle, isSaved: true }]);
        }
    };
    
    const allJobsWithSaveStatus = useMemo(() => {
        const savedIds = new Set(savedJobs.map(j => j.id));
        return suggestions.map(j => ({ ...j, isSaved: savedIds.has(j.id) }));
    }, [suggestions, savedJobs]);

    const filteredCompanies = useMemo(() => MOCK_COMPANIES.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase())), [searchTerm]);

    const handleAnalyzeGaps = async () => {
        if (!selectedCompany) return;
        setIsAnalyzing(true);
        setAnalysis(null);
        const result = await performGapAnalysis(userProfile, selectedCompany.name, targetRole);
        setAnalysis(result);
        setIsAnalyzing(false);
    };

    const handleCreateRoadmapFromGaps = () => {
        if (!analysis || !analysis.gapSkills) return;
        setPendingRoadmapGaps(analysis.gapSkills);
        navigateTo(Page.Roadmap);
    };

    const tabs = ['AI Suggestions', 'Browse Companies', 'Gap Analysis', 'Saved Matches'];

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Company & Role Matching</h2>
                <p className="mt-1 text-gray-600">Discover opportunities that match your skills and experience</p>
            </div>

            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab as any)}
                            className={`${activeTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}>
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>

            {activeTab === 'AI Suggestions' && (
                <div>
                    {isLoadingSuggestions ? (
                        <div className="text-center py-10"><PageSpinner/> <p className="mt-2 text-gray-600">Generating AI suggestions...</p></div>
                    ) : (
                        <div className="space-y-6">
                            {allJobsWithSaveStatus.length > 0 ? allJobsWithSaveStatus.map(job => (
                                <JobCard key={job.id} job={job} onSaveToggle={handleSaveToggle} />
                            )) : <p>No suggestions found.</p>}
                        </div>
                    )}
                </div>
            )}
            
            {activeTab === 'Browse Companies' && (
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="font-semibold mb-4">Select a Company for Gap Analysis</h3>
                    <input type="text" placeholder="Search for a company..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md mb-4"/>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {filteredCompanies.map(company => (
                            <button key={company.id} onClick={() => {setSelectedCompany(company); setActiveTab('Gap Analysis')}} className={`p-4 border rounded-lg flex flex-col items-center justify-center text-center hover:shadow-md hover:border-blue-500 transition-all ${selectedCompany?.id === company.id ? 'border-blue-500 ring-2 ring-blue-200' : ''}`}>
                                <img src={company.logo} alt={`${company.name} logo`} className="h-12 w-12 object-contain mb-2"/>
                                <span className="font-medium text-sm">{company.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'Gap Analysis' && (
                 <div className="bg-white p-6 rounded-lg shadow-sm">
                     <h3 className="font-semibold mb-4">Skill Gap Analysis</h3>
                     {!selectedCompany ? (
                         <div className="text-center py-10">
                             <p className="text-gray-600">Please select a company from the "Browse Companies" tab first.</p>
                             <button onClick={() => setActiveTab('Browse Companies')} className="mt-2 text-blue-600 font-semibold">Browse Companies</button>
                         </div>
                     ) : (
                         <div>
                            <div className="flex flex-col sm:flex-row gap-4 items-end bg-gray-50 p-4 rounded-lg mb-6">
                                <div className="flex-grow">
                                    <label className="block text-sm font-medium text-gray-700">Selected Company</label>
                                    <div className="mt-1 flex items-center gap-2">
                                        <img src={selectedCompany.logo} alt={`${selectedCompany.name} logo`} className="h-8 w-8"/>
                                        <span className="font-semibold text-lg">{selectedCompany.name}</span>
                                    </div>
                                </div>
                                 <div className="flex-grow">
                                    <label className="block text-sm font-medium text-gray-700">Target Role</label>
                                    <input type="text" value={targetRole} onChange={e => setTargetRole(e.target.value)} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                                <button onClick={handleAnalyzeGaps} disabled={isAnalyzing} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-blue-300 w-full sm:w-auto">
                                    {isAnalyzing ? 'Analyzing...' : 'Analyze Gaps'}
                                </button>
                            </div>

                             {isAnalyzing && <div className="text-center py-10"><PageSpinner/> <p className="mt-2 text-gray-600">Performing AI gap analysis...</p></div>}
                             
                             {analysis && (
                                <div className="space-y-4">
                                    <SkillList title="Your Skills" skills={analysis.userSkills} color="blue" />
                                    <SkillList title="Missing Skills (Gap)" skills={analysis.gapSkills} color="red" />
                                    <SkillList title="All Required Skills" skills={analysis.requiredSkills} color="gray" />
                                    {analysis.gapSkills.length > 0 && (
                                        <div className="text-center pt-6 border-t mt-6">
                                             <p className="text-gray-700 mb-4">Bridge your skill gap with a personalized learning plan.</p>
                                             <button onClick={handleCreateRoadmapFromGaps} className="bg-green-600 text-white font-bold px-6 py-3 rounded-lg hover:bg-green-700 text-base">
                                                Create Roadmap from Gaps
                                            </button>
                                        </div>
                                    )}
                                </div>
                             )}
                         </div>
                     )}
                 </div>
            )}

            {activeTab === 'Saved Matches' && (
                 <div className="space-y-6">
                    {savedJobs.length > 0 ? savedJobs.map(job => (
                        <JobCard key={job.id} job={job} onSaveToggle={handleSaveToggle} />
                    )) : (
                        <div className="text-center py-10 bg-white rounded-lg shadow-sm">
                            <p className="text-gray-600">You haven't saved any matches yet.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const SkillList: React.FC<{title: string, skills: string[], color: 'blue' | 'red' | 'gray'}> = ({title, skills, color}) => {
    const colors = {
        blue: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
        red: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' },
        gray: { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300' },
    };
    const c = colors[color];

    return (
        <div className={`border ${c.border} rounded-lg p-4`}>
            <h4 className={`font-semibold mb-2 ${c.text}`}>{title}</h4>
            <div className="flex flex-wrap gap-2">
                {(skills || []).length > 0 ? (skills || []).map(skill => (
                    <span key={skill} className={`px-2.5 py-1 text-sm rounded-full ${c.bg} ${c.text}`}>
                        {skill}
                    </span>
                )) : <p className="text-sm text-gray-500">None</p>}
            </div>
        </div>
    );
};

// Icons
const BookmarkIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>;
const BookmarkCheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path><polyline points="9 10 12 13 22 3"></polyline></svg>;
const PageSpinner = () => <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;

export default MatchingPage;