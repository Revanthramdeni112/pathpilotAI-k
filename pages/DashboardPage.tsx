import React, { useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Page, ProgressRecord } from '../types';

const ProgressGraph: React.FC<{ history: ProgressRecord[] }> = ({ history }) => {
    const data = useMemo(() => {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - i);
            return d.toISOString().split('T')[0];
        }).reverse();

        return last7Days.map(date => {
            const record = history.find(h => h.date === date);
            return {
                date,
                day: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
                count: record ? record.milestonesCompleted : 0,
            };
        });
    }, [history]);

    const maxCount = Math.max(...data.map(d => d.count), 1);

    return (
        <div className="p-4">
             <h3 className="font-semibold text-lg mb-4">Daily Progress (Last 7 Days)</h3>
            <div className="flex justify-between items-end h-48 border-l border-b border-gray-200 pl-4 pb-4">
                {data.map(({ day, count, date }) => (
                    <div key={date} className="flex-1 flex flex-col items-center justify-end">
                        <div 
                            className="w-3/5 bg-blue-500 rounded-t-md hover:bg-blue-600 transition-all"
                            style={{ height: `${(count / maxCount) * 100}%` }}
                            title={`${count} milestones on ${date}`}
                        ></div>
                        <span className="text-xs text-gray-500 mt-2">{day}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};


const DashboardPage: React.FC = () => {
    const { userProfile, navigateTo, progressHistory } = useAppContext();

    const profileCompleteness = useMemo(() => {
        let score = 0;
        if (userProfile.degree) score += 20;
        if (userProfile.university) score += 20;
        if (userProfile.cgpa) score += 20;
        if (userProfile.skills.length > 0) score += 20;
        if (userProfile.resumeFileName) score += 20;
        return score;
    }, [userProfile]);

    const Card: React.FC<{title: string, description: string, onClick: () => void, icon: React.ReactNode}> = ({ title, description, onClick, icon }) => (
        <button onClick={onClick} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow text-left flex items-center space-x-4 w-full">
            <div className="flex-shrink-0">{icon}</div>
            <div>
                <h3 className="font-semibold text-gray-800">{title}</h3>
                <p className="text-sm text-gray-500">{description}</p>
            </div>
        </button>
    );
    
    const RecommendationCard: React.FC<{text: string, actionText: string, onClick: () => void, icon: React.ReactNode, color: string}> = ({text, actionText, onClick, icon, color}) => (
        <div className={`p-4 rounded-lg bg-opacity-10 ${color}`}>
            <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">{icon}</div>
                <div>
                    <p className="text-sm font-medium text-gray-700">{text}</p>
                    <button onClick={onClick} className="text-sm font-semibold text-blue-600 hover:underline mt-1">{actionText} &rarr;</button>
                </div>
            </div>
        </div>
    );
    
    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
                <p className="mt-1 text-gray-600">Welcome back, {userProfile.fullName}!</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <Card title="Complete Profile" description="Update your information" onClick={() => navigateTo(Page.Profile)} icon={<ProfileIcon />} />
                 <Card title="Find Matches" description="Discover opportunities" onClick={() => navigateTo(Page.Matching)} icon={<FindMatchesIcon />} />
                 <Card title="Learning Path" description="Build your skills" onClick={() => navigateTo(Page.Roadmap)} icon={<LearningPathIcon />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg mb-4">Profile Status</h3>
                    <div className="mb-2 flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-600">Profile Completeness</span>
                        <span className="text-sm font-bold text-blue-600">{profileCompleteness}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${profileCompleteness}%` }}></div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-4 text-center">
                        <div>
                            <p className="text-2xl font-bold">{userProfile.skills.length}</p>
                            <p className="text-sm text-gray-500">Skills</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">{userProfile.internships.length}</p>
                            <p className="text-sm text-gray-500">Experiences</p>
                        </div>
                    </div>
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg flex items-center space-x-3">
                        <InfoIcon />
                        <p className="text-sm text-blue-800">Complete your profile to unlock better job matching. <button onClick={() => navigateTo(Page.Profile)} className="font-semibold hover:underline">Complete Profile &rarr;</button></p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                     <h3 className="font-semibold text-lg mb-4">Quick Stats</h3>
                     <div className="space-y-4">
                        <StatItem icon={<CalendarIcon/>} label="Member Since" value="Nov 12, 2025" />
                        <StatItem icon={<ClockIcon/>} label="Days Active" value="0" />
                        <StatItem icon={<TrendingUpIcon/>} label="Career Level" value="Growing" />
                     </div>
                     <div className="mt-6 text-center">
                        <RocketIcon />
                        <p className="text-sm text-gray-500 mt-2">Keep building your career!</p>
                     </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <ProgressGraph history={progressHistory} />
                </div>
                 <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg mb-4">Recommendations</h3>
                     <div className="space-y-3">
                        <RecommendationCard 
                            text="Complete your profile to unlock better job matching" 
                            actionText="Complete Profile" 
                            onClick={() => navigateTo(Page.Profile)} 
                            icon={<UserCircleIcon color="text-blue-500" />}
                            color="bg-blue-100" />
                        <RecommendationCard 
                            text="Upload your resume for AI-powered skill analysis" 
                            actionText="Upload Resume" 
                            onClick={() => navigateTo(Page.Profile)} 
                            icon={<UploadIcon color="text-green-500" />}
                            color="bg-green-100" />
                        <RecommendationCard 
                            text="Discover companies that match your skills" 
                            actionText="Find Matches" 
                            onClick={() => navigateTo(Page.Matching)} 
                            icon={<DiscoverIcon color="text-purple-500" />}
                            color="bg-purple-100" />
                        <RecommendationCard 
                            text="Create a learning roadmap for your dream job" 
                            actionText="Start Learning" 
                            onClick={() => navigateTo(Page.Roadmap)}
                            icon={<RoadmapOrangeIcon color="text-orange-500" />}
                            color="bg-orange-100" />
                     </div>
                </div>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-sm text-center">
                     <h3 className="font-semibold text-lg mb-4 text-left">Recent Matches</h3>
                     <TargetIcon />
                     <h4 className="font-semibold mt-4">No Matches Yet</h4>
                     <p className="text-sm text-gray-500 mt-1">Complete your profile and discover job opportunities that fit your skills</p>
                     <button onClick={() => navigateTo(Page.Matching)} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">Find Matches</button>
                </div>
                 <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="font-semibold text-lg mb-4">Upcoming Tasks</h3>
                     <div className="border border-gray-200 rounded-lg p-4 flex justify-between items-center">
                        <div>
                            <p className="font-medium">Practice Mock Interview</p>
                            <p className="text-sm text-gray-500">Tomorrow</p>
                        </div>
                        <span className="text-xs font-semibold bg-red-100 text-red-700 px-2 py-1 rounded-full">high</span>
                     </div>
                </div>
            </div>
        </div>
    );
}

const StatItem: React.FC<{icon: React.ReactNode, label: string, value: string}> = ({ icon, label, value }) => (
    <div className="flex items-center">
        <div className="flex-shrink-0">{icon}</div>
        <div className="ml-3">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="font-semibold text-gray-800">{value}</p>
        </div>
    </div>
);

// SVG Icons
const ProfileIcon = () => <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div>;
const FindMatchesIcon = () => <div className="h-12 w-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></div>;
const LearningPathIcon = () => <div className="h-12 w-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg></div>;
const InfoIcon = () => <svg className="h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>;
const CalendarIcon = () => <svg className="h-6 w-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>;
const ClockIcon = () => <svg className="h-6 w-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>;
const TrendingUpIcon = () => <svg className="h-6 w-6 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>;
const RocketIcon = () => <svg className="h-16 w-16 text-gray-300 mx-auto" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.3.05-3.05-.64-.75-2.16-.8-3.05-.05z"></path><path d="M17.5 7.5c1.5-1.26 2-5 2-5s-3.74.5-5 2c-.71.84-.7 2.3-.05 3.05.64.75 2.16.8 3.05.05z"></path><path d="M12 22s4-3 7-10c3-7-7-17-7-17s-10 10-7 17c3 7 7 10 7 10z"></path></svg>;
const TargetIcon = () => <svg className="h-20 w-20 text-gray-300 mx-auto" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>;
const MapIcon = () => <svg className="h-20 w-20 text-gray-300 mx-auto" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"></polygon><line x1="8" y1="2" x2="8" y2="18"></line><line x1="16" y1="6" x2="16" y2="22"></line></svg>;
const UserCircleIcon = ({color}: {color: string}) => <svg className={`h-6 w-6 ${color}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>;
const UploadIcon = ({color}: {color: string}) => <svg className={`h-6 w-6 ${color}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>;
const DiscoverIcon = ({color}: {color: string}) => <svg className={`h-6 w-6 ${color}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>;
const RoadmapOrangeIcon = ({color}: {color: string}) => <svg className={`h-6 w-6 ${color}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6.52a2.46 2.46 0 1 0-2.51 3.86L9.22 15.61a2.48 2.48 0 1 0-1.15 3.32l8.93-5.24a2.46 2.46 0 1 0 1-7.17Z"></path></svg>;

export default DashboardPage;