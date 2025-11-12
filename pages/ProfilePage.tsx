import React, { useState, useMemo, ChangeEvent } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import type { UserProfile } from '../types';
import { DEGREES, BRANCHES } from '../constants';

const ProfilePage: React.FC = () => {
    const { userProfile, setUserProfile } = useAppContext();
    const [formData, setFormData] = useState<UserProfile>(userProfile);
    const [skillInput, setSkillInput] = useState('');

    const profileCompleteness = useMemo(() => {
        let score = 0;
        if (formData.degree) score += 20;
        if (formData.university) score += 20;
        if (formData.cgpa) score += 20;
        if (formData.skills.length > 0) score += 20;
        if (formData.resumeFileName) score += 20;
        return score;
    }, [formData]);

    const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAddSkill = () => {
        if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
            setFormData(prev => ({ ...prev, skills: [...prev.skills, skillInput.trim()] }));
            setSkillInput('');
        }
    };
    
    const handleRemoveSkill = (skillToRemove: string) => {
        setFormData(prev => ({...prev, skills: prev.skills.filter(skill => skill !== skillToRemove)}));
    };
    
    const handleResumeUpload = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFormData(prev => ({ ...prev, resumeFileName: e.target.files![0].name }));
        }
    };

    const handleSaveProfile = () => {
        setUserProfile(formData);
        alert('Profile saved successfully!');
    };

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Profile Settings</h2>
                <p className="mt-1 text-gray-600">Complete your profile to get personalized career recommendations</p>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm">
                 <div className="mb-2 flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Profile Completeness</span>
                    <span className="text-sm font-bold text-blue-600">{profileCompleteness}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                    <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${profileCompleteness}%` }}></div>
                </div>
                 <p className="text-sm text-gray-500">Complete more sections to improve your profile visibility</p>
                 <ul className="list-disc list-inside text-sm text-yellow-700 mt-2">
                    {!formData.degree && <li>Add your degree</li>}
                    {!formData.university && <li>Add your university</li>}
                    {!formData.cgpa && <li>Add your CGPA</li>}
                    {formData.skills.length === 0 && <li>Add your skills</li>}
                    {!formData.resumeFileName && <li>Upload your resume</li>}
                 </ul>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                <h3 className="text-lg font-semibold border-b pb-3">Personal Information</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Full Name</label>
                        <input type="text" name="fullName" value={formData.fullName} readOnly className="mt-1 block w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                        <p className="text-xs text-gray-500 mt-1">Contact support to change your name</p>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Email</label>
                        <input type="email" name="email" value={formData.email} readOnly className="mt-1 block w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                    </div>
                </div>
            </div>

             <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                 <h3 className="text-lg font-semibold border-b pb-3">Academic Information</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">CGPA / GPA</label>
                        <input type="text" name="cgpa" placeholder="e.g., 3.75" value={formData.cgpa} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                        <p className="text-xs text-gray-500 mt-1">On a scale of 0.0 to 10.0</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Graduation Year</label>
                        <input type="text" name="graduationYear" placeholder="2024" value={formData.graduationYear} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Degree</label>
                        <select name="degree" value={formData.degree} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm">
                            <option value="">-- Select Degree --</option>
                            {DEGREES.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Branch</label>
                        <select name="branch" value={formData.branch} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm">
                             <option value="">-- Select Branch --</option>
                             {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">University</label>
                        <input type="text" name="university" placeholder="e.g., Stanford University" value={formData.university} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                    </div>
                </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                <h3 className="text-lg font-semibold border-b pb-3">Skills</h3>
                <div className="flex items-center gap-2">
                    <input 
                        type="text" 
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                        placeholder="Type a skill and press Enter" 
                        className="flex-grow px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm"
                    />
                    <button onClick={handleAddSkill} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                    {formData.skills.length > 0 ? formData.skills.map(skill => (
                         <span key={skill} className="bg-blue-100 text-blue-800 text-sm font-medium mr-2 px-2.5 py-0.5 rounded-full flex items-center">
                            {skill}
                            <button onClick={() => handleRemoveSkill(skill)} className="ml-2 text-blue-600 hover:text-blue-800">&times;</button>
                        </span>
                    )) : <p className="text-sm text-gray-500">No skills added yet. Start typing to add skills.</p>}
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                <h3 className="text-lg font-semibold border-b pb-3">Experience</h3>
                <p className="text-sm text-gray-500">No internships added yet.</p>
                <button className="flex items-center gap-1 text-sm font-medium text-blue-600 border border-gray-300 px-3 py-1.5 rounded-md hover:bg-gray-50">+ Add Internship</button>
            </div>
            
             <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                <h3 className="text-lg font-semibold border-b pb-3">Certificates</h3>
                <p className="text-sm text-gray-500">No certificates added yet.</p>
                <button className="flex items-center gap-1 text-sm font-medium text-blue-600 border border-gray-300 px-3 py-1.5 rounded-md hover:bg-gray-50">+ Add Certificate</button>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                <h3 className="text-lg font-semibold border-b pb-3">Resume</h3>
                 {!formData.resumeFileName && (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-lg flex items-center gap-3">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        <p className="text-sm">No resume uploaded. Upload your resume to get better job matches.</p>
                    </div>
                )}
                 <div className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M12 15l-4-4m0 0l4-4m-4 4h12" /></svg>
                    <label htmlFor="resume-upload" className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-500 cursor-pointer">
                        Click to upload your resume
                    </label>
                    <input id="resume-upload" name="resume-upload" type="file" className="sr-only" onChange={handleResumeUpload} accept=".pdf,.doc,.docx,.txt" />
                    <p className="mt-1 text-xs text-gray-500">{formData.resumeFileName ? `Uploaded: ${formData.resumeFileName}` : "PDF, DOC, DOCX, or TXT (MAX. 100MB)"}</p>
                 </div>
            </div>

             <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
                 <h3 className="text-lg font-semibold border-b pb-3">Preferences</h3>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Preferred Location</label>
                    <input type="text" name="preferredLocation" placeholder="e.g., San Francisco, Remote" value={formData.preferredLocation} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm"/>
                </div>
            </div>

            <div className="flex justify-end">
                <button onClick={handleSaveProfile} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">Save Profile</button>
            </div>
        </div>
    );
};

export default ProfilePage;