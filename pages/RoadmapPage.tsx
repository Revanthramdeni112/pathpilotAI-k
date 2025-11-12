import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { generateLearningRoadmap, generatePracticeTest, generateInterviewQuestions, generateSpeech, getInterviewFeedback } from '../services/geminiService';
import type { Roadmap, RoadmapMilestone, Question, MockInterviewQuestion, InterviewFeedback, ProgressRecord } from '../types';

// Audio decoding helpers from Gemini documentation
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


const getResourceIcon = (resourceTitle: string) => {
    const lowerText = resourceTitle.toLowerCase();
    if (lowerText.includes('youtube') || lowerText.includes('video') || lowerText.includes('watch')) {
        return <VideoIcon />;
    }
    if (lowerText.includes('read') || lowerText.includes('article') || lowerText.includes('documentation') || lowerText.includes('mdn')) {
        return <BookIcon />;
    }
    if (lowerText.includes('build') || lowerText.includes('project') || lowerText.includes('code') || lowerText.includes('practice')) {
        return <CodeIcon />;
    }
    return <LinkIcon />;
};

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


const RoadmapPage: React.FC = () => {
    const { userProfile, roadmap, setRoadmap, pendingRoadmapGaps, setPendingRoadmapGaps, progressHistory, setProgressHistory } = useAppContext();
    const [targetRole, setTargetRole] = useState('Software Engineer');
    const [targetCompany, setTargetCompany] = useState('Cognizant');
    const [timeline, setTimeline] = useState(136); // days
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [currentTab, setCurrentTab] = useState(roadmap ? 'Active Roadmap' : 'Create New');
    
    // State to manage context for weekly activities
    const [selectedWeek, setSelectedWeek] = useState<{ week: number; title: string; topics: string[] } | null>(null);

    // Practice test state
    const [practiceTest, setPracticeTest] = useState<Question[] | null>(null);
    const [isGeneratingTest, setIsGeneratingTest] = useState(false);
    const [testError, setTestError] = useState('');
    const [userAnswers, setUserAnswers] = useState<{ [key: number]: string }>({});
    const [testScore, setTestScore] = useState<number | null>(null);

    // Mock interview state
    const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
    const [interviewQuestions, setInterviewQuestions] = useState<MockInterviewQuestion[]>([]);
    const [isGeneratingInterview, setIsGeneratingInterview] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const [interviewFeedback, setInterviewFeedback] = useState<InterviewFeedback | null>(null);
    const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
    
    // Voice input state
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const recognitionRef = useRef<any>(null);


    useEffect(() => {
        // Fix: Cast window to `any` to access browser-specific SpeechRecognition APIs without TypeScript errors.
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            const recognition = recognitionRef.current;
            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onresult = (event: any) => {
                let interimTranscript = '';
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                setTranscript(finalTranscript + interimTranscript);
            };

            recognition.onend = () => {
                setIsRecording(false);
                // Save final transcript to the question
                setInterviewQuestions(prev => {
                    const newQuestions = [...prev];
                    if (newQuestions[currentQuestionIndex]) {
                       newQuestions[currentQuestionIndex].answer = transcript;
                    }
                    return newQuestions;
                });
            };
        }
    }, [currentQuestionIndex, transcript]);


    // Auto-navigate to "Create New" if pending gaps are set
    useEffect(() => {
        if(pendingRoadmapGaps){
            setCurrentTab('Create New');
        }
    }, [pendingRoadmapGaps]);

    const handleGenerateRoadmap = async () => {
        setIsLoading(true);
        setError('');
        try {
            const newRoadmap = await generateLearningRoadmap(userProfile, targetRole, targetCompany, timeline, pendingRoadmapGaps);
            if (newRoadmap) {
                setRoadmap(newRoadmap);
                setCurrentTab('Active Roadmap');
                setPendingRoadmapGaps(null);
                // Reset other states
                setPracticeTest(null);
                setUserAnswers({});
                setTestScore(null);
                setInterviewQuestions([]);
                setInterviewFeedback(null);
                setSelectedWeek(null);
            } else {
                setError('Failed to generate roadmap. Please check your API key and try again.');
            }
        } catch (e) {
            setError('An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    // --- Practice Test Logic ---
    const handleGeneratePracticeTest = async (topics: string[]) => {
        if (!roadmap || topics.length === 0) return;
        setIsGeneratingTest(true);
        setTestError('');
        setPracticeTest(null);
        setUserAnswers({});
        setTestScore(null);
        try {
            const newTest = await generatePracticeTest(roadmap, topics);
            setPracticeTest(newTest || []);
        } catch (e) {
            setTestError('An unexpected error occurred while generating the test.');
        } finally {
            setIsGeneratingTest(false);
        }
    };

    const handleAnswerChange = (questionIndex: number, answer: string) => {
        setUserAnswers(prev => ({...prev, [questionIndex]: answer}));
    };

    const handleSubmitTest = () => {
        if (!practiceTest) return;
        let score = 0;
        practiceTest.forEach((q, index) => {
            if (userAnswers[index] === q.correctAnswer) {
                score++;
            }
        });
        setTestScore((score / practiceTest.length) * 100);
    };

    // --- Mock Interview Logic ---
    const handleStartInterview = async (topics: string[]) => {
        if (topics.length === 0) return;
        setIsGeneratingInterview(true);
        setInterviewQuestions([]);
        setInterviewFeedback(null);
        try {
            const questions = await generateInterviewQuestions(topics, difficulty);
            setInterviewQuestions(questions || []);
            setCurrentQuestionIndex(0);
            setTranscript('');
        } catch (e) {
            console.error("Failed to generate interview", e);
        } finally {
            setIsGeneratingInterview(false);
        }
    };

    const handleRecordToggle = () => {
        if (!recognitionRef.current) {
            alert("Speech recognition is not supported in this browser.");
            return;
        }
        if (isRecording) {
            recognitionRef.current.stop();
        } else {
            setTranscript(interviewQuestions[currentQuestionIndex]?.answer || '');
            recognitionRef.current.start();
            setIsRecording(true);
        }
    };

    const handleEndInterviewAndGetFeedback = async () => {
        if (interviewQuestions.length === 0) return;
        setIsGeneratingFeedback(true);
        setInterviewFeedback(null);
        try {
            // Ensure final answer is saved if recording was active
            const finalQuestions = [...interviewQuestions];
            if(isRecording) {
                 recognitionRef.current.stop();
            }
            if (finalQuestions[currentQuestionIndex] && transcript) {
                finalQuestions[currentQuestionIndex].answer = transcript;
            }

            const feedback = await getInterviewFeedback(finalQuestions);
            setInterviewFeedback(feedback);
        } catch (e) {
            console.error("Failed to get feedback", e);
        } finally {
            setIsGeneratingFeedback(false);
            setInterviewQuestions([]); // Clear questions to show feedback
        }
    };
    
    const handlePlayAudio = async (text: string) => {
        setIsPlayingAudio(true);
        try {
            const audioB64 = await generateSpeech(text);
            if (audioB64) {
                const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                const audioBytes = decode(audioB64);
                const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);
                const source = audioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(audioContext.destination);
                source.start();
                source.onended = () => setIsPlayingAudio(false);
            } else {
                setIsPlayingAudio(false);
            }
        } catch (error) {
            console.error("Error playing audio", error);
            setIsPlayingAudio(false);
        }
    };
    
    // --- General Roadmap Logic ---
    const handleToggleMilestone = (weekIndex: number, milestoneIndex: number) => {
        if (!roadmap) return;
        
        const newRoadmap = JSON.parse(JSON.stringify(roadmap)); // Deep copy
        const milestone = newRoadmap.weeks[weekIndex].milestones[milestoneIndex];
        const wasCompleted = milestone.completed;
        milestone.completed = !milestone.completed;
        setRoadmap(newRoadmap);

        // Update progress history
        const today = new Date().toISOString().split('T')[0];
        setProgressHistory(prevHistory => {
            const newHistory = JSON.parse(JSON.stringify(prevHistory));
            let todayRecord = newHistory.find((r: ProgressRecord) => r.date === today);
            
            if (!todayRecord) {
                todayRecord = { date: today, milestonesCompleted: 0 };
                newHistory.push(todayRecord);
            }
            
            if (milestone.completed && !wasCompleted) { // Just completed
                 todayRecord.milestonesCompleted++;
            } else if (!milestone.completed && wasCompleted) { // Just un-completed
                todayRecord.milestonesCompleted = Math.max(0, todayRecord.milestonesCompleted - 1);
            }
            
            return newHistory;
        });
    };

    const progressStats = useMemo(() => {
        if (!roadmap) return { total: 0, completed: 0, percentage: 0 };
        let total = 0;
        let completed = 0;
        (roadmap.weeks || []).forEach(w => {
            total += (w.milestones || []).length;
            completed += (w.milestones || []).filter(m => m.completed).length;
        });
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { total, completed, percentage };
    }, [roadmap]);

    const tabs = ['Active Roadmap', 'Create New', 'Practice Tests', 'Mock Interview', 'History'];

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Learning Roadmap</h2>
                <p className="mt-1 text-gray-600">Your personalized path to career success</p>
            </div>
            
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button key={tab} onClick={() => setCurrentTab(tab)}
                            className={`${currentTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}>
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>
            
            {currentTab === 'Create New' && (
                 <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-sm">
                     <h3 className="text-xl font-semibold mb-6">Create Learning Roadmap</h3>
                        {pendingRoadmapGaps && (
                             <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-6">
                                <p className="font-semibold">Creating a targeted roadmap to fill these skill gaps:</p>
                                <p className="text-sm">{pendingRoadmapGaps.join(', ')}</p>
                            </div>
                        )}
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Target Role *</label>
                                <input type="text" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100 sm:text-sm"/>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Target Company (Optional)</label>
                                <select value={targetCompany} onChange={(e) => setTargetCompany(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm sm:text-sm">
                                    <option>Cognizant</option>
                                    <option>Google</option>
                                    <option>Microsoft</option>
                                    <option>Amazon</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Timeline *</label>
                                <div className="mt-2 flex items-center gap-4">
                                    <span className="text-xs">1 month</span>
                                    <input type="range" min="30" max="365" value={timeline} onChange={(e) => setTimeline(Number(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" />
                                     <span className="text-xs">12 months</span>
                                </div>
                                 <div className="text-center mt-2 font-semibold">{timeline} days <span className="text-gray-500 font-normal">&asymp; {(timeline / 30).toFixed(1)} months</span></div>
                            </div>
                             {error && <p className="text-sm text-red-600">{error}</p>}
                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <button className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 hover:bg-gray-50">Cancel</button>
                                <button onClick={handleGenerateRoadmap} disabled={isLoading} className="px-4 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 flex items-center gap-2">
                                     {isLoading ? <Spinner /> : <BoltIcon />}
                                     {isLoading ? 'Generating...' : 'Generate Roadmap'}
                                </button>
                            </div>
                        </div>
                 </div>
            )}
            
            {currentTab === 'Active Roadmap' && roadmap && (
                 <div className="bg-white p-8 rounded-lg shadow-sm">
                      <h3 className="text-xl font-semibold mb-2">Your Roadmap to become a {roadmap.targetRole}</h3>
                     <p className="text-gray-600 mb-6">A {Math.round(roadmap.timeline / 7)}-week plan to achieve your goals.</p>
                     
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        <div className="border rounded-lg p-4">
                            <h4 className="font-semibold mb-2">Progress Overview</h4>
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-sm font-medium text-gray-600">Overall Completion</span>
                                <span className="text-sm font-bold text-blue-600">{progressStats.percentage}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${progressStats.percentage}%` }}></div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{progressStats.completed} of {progressStats.total} milestones completed.</p>
                        </div>
                         <div className="border rounded-lg">
                            <ProgressGraph history={progressHistory} />
                         </div>
                     </div>

                     <div className="space-y-6">
                         {(roadmap.weeks || []).map((week, weekIndex) => (
                             <div key={week.week} className="border-l-4 border-blue-500 pl-4 py-2">
                                <h4 className="font-bold text-lg">Week {week.week}: {week.title}</h4>
                                <div className="mt-3 space-y-4">
                                    {(week.milestones || []).map((milestone: RoadmapMilestone, milestoneIndex: number) => (
                                         <div key={milestoneIndex} className="p-4 bg-gray-50 rounded-md">
                                            <div className="flex items-start gap-4">
                                                <input type="checkbox" checked={milestone.completed} onChange={() => handleToggleMilestone(weekIndex, milestoneIndex)} className="mt-1 h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"/>
                                                <div className="flex-grow">
                                                    <p className={`font-semibold ${milestone.completed ? 'line-through text-gray-500' : ''}`}>{milestone.title}</p>
                                                    <p className="text-sm text-gray-600 mt-1">{milestone.description}</p>
                                                    <div className="mt-3 border-t pt-3">
                                                        <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">Suggested Resources</h5>
                                                        <ul className="space-y-2 text-sm">
                                                          {(milestone.resources || []).map((resource, resourceIndex) => (
                                                            <li key={resourceIndex} className="flex items-start gap-3">
                                                                <span className="text-gray-400 mt-0.5">{getResourceIcon(resource.title)}</span>
                                                                <a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline hover:text-blue-800 transition-colors">
                                                                    {resource.title}
                                                                </a>
                                                            </li>
                                                          ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>
                                         </div>
                                    ))}
                                </div>
                                 <div className="mt-4 flex items-center gap-3">
                                    <button
                                        onClick={() => {
                                            const topics = (week.milestones || []).map(m => m.title);
                                            setSelectedWeek({ week: week.week, title: week.title, topics });
                                            setCurrentTab('Practice Tests');
                                            setPracticeTest(null);
                                            setTestScore(null);
                                        }}
                                        className="text-sm font-medium text-blue-600 border border-blue-200 bg-blue-50 px-3 py-1.5 rounded-md hover:bg-blue-100"
                                    >
                                        Practice Test for this Week
                                    </button>
                                     <button
                                        onClick={() => {
                                            const topics = (week.milestones || []).map(m => m.title);
                                            setSelectedWeek({ week: week.week, title: week.title, topics });
                                            setCurrentTab('Mock Interview');
                                            setInterviewQuestions([]);
                                            setInterviewFeedback(null);
                                        }}
                                        className="text-sm font-medium text-purple-600 border border-purple-200 bg-purple-50 px-3 py-1.5 rounded-md hover:bg-purple-100"
                                    >
                                        Mock Interview for this Week
                                    </button>
                                </div>
                             </div>
                         ))}
                     </div>
                 </div>
            )}
            
            {currentTab === 'Practice Tests' && (
                 <div className="bg-white p-8 rounded-lg shadow-sm">
                    <h3 className="text-xl font-semibold mb-4">Practice Test</h3>
                     {isGeneratingTest && <div className="text-center p-8"><PageSpinner /><p className="mt-2">Generating test...</p></div>}
                     {testError && <p className="text-red-600">{testError}</p>}

                    {!roadmap ? (
                         <div className="text-center py-12"><p>You need an active roadmap to generate a practice test.</p></div>
                    ) : testScore !== null ? (
                        <div className="text-center">
                            <h4 className="text-2xl font-bold">Your Score: <span className={testScore >= 70 ? 'text-green-600' : 'text-orange-500'}>{testScore.toFixed(0)}%</span></h4>
                             <button onClick={() => selectedWeek && handleGeneratePracticeTest(selectedWeek.topics)} disabled={!selectedWeek} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-gray-400">Take Another Test</button>
                        </div>
                    ) : !practiceTest && !isGeneratingTest ? (
                         <div className="text-center">
                             {selectedWeek ? (
                                <>
                                    <p className="mb-4">Test your knowledge on topics from <strong>Week {selectedWeek.week}: {selectedWeek.title}</strong></p>
                                    <button onClick={() => handleGeneratePracticeTest(selectedWeek.topics)} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">Generate Test</button>
                                </>
                             ) : (
                                <p>Please select a week from the 'Active Roadmap' tab to start a practice test.</p>
                             )}
                         </div>
                    ) : practiceTest && (
                         <div className="space-y-6">
                             <p className="font-semibold text-center text-gray-700">Test for Week {selectedWeek?.week}: {selectedWeek?.title}</p>
                            {practiceTest.map((q, index) => (
                                <div key={index} className="border p-4 rounded-lg">
                                    <p className="font-semibold">{index + 1}. {q.question}</p>
                                    <div className="mt-3 space-y-2">
                                        {(q.options || []).map((option) => {
                                            const isChecked = userAnswers[index] === option;
                                            return (
                                                <label key={option} className={`flex items-center p-2 border rounded-md cursor-pointer ${isChecked ? 'bg-blue-100 border-blue-300' : 'bg-gray-50'}`}>
                                                    <input type="radio" name={`q-${index}`} value={option} checked={isChecked} onChange={() => handleAnswerChange(index, option)} className="h-4 w-4 text-blue-600" />
                                                    <span className="ml-3 text-sm">{option}</span>
                                                </label>
                                            )
                                        })}
                                    </div>
                                </div>
                            ))}
                             <button onClick={handleSubmitTest} className="w-full bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700">Submit & See Score</button>
                         </div>
                    )}
                </div>
            )}
            
            {currentTab === 'Mock Interview' && (
                <div className="bg-white p-8 rounded-lg shadow-sm">
                    <h3 className="text-xl font-semibold mb-4">Mock Interview</h3>
                    {!roadmap ? <div className="text-center py-12"><p>You need an active roadmap for a mock interview.</p></div>
                    : isGeneratingFeedback ? <div className="text-center p-8"><PageSpinner /><p className="mt-2">Generating your feedback...</p></div>
                    : interviewFeedback ? (
                         <div>
                            <h4 className="text-lg font-bold text-gray-800 mb-4">Personalized Interview Feedback</h4>
                            <div className="space-y-4">
                                <div>
                                    <h5 className="font-semibold text-blue-700">Summary</h5>
                                    <p className="text-gray-600 text-sm mt-1">{interviewFeedback.overallSummary}</p>
                                </div>
                                 <div>
                                    <h5 className="font-semibold text-green-700">Potential Strengths in Your Answers</h5>
                                     <ul className="list-disc list-inside text-sm text-gray-600 mt-1 space-y-1">
                                         {(interviewFeedback.strengths || []).map((s, i) => <li key={i}>{s}</li>)}
                                     </ul>
                                </div>
                                 <div>
                                    <h5 className="font-semibold text-orange-700">Areas for Improvement Based on Your Answers</h5>
                                     <ul className="list-disc list-inside text-sm text-gray-600 mt-1 space-y-1">
                                         {(interviewFeedback.areasForImprovement || []).map((s, i) => <li key={i}>{s}</li>)}
                                     </ul>
                                </div>
                            </div>
                            <button onClick={() => setInterviewFeedback(null)} className="mt-6 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">Start Another Interview</button>
                        </div>
                    )
                    : (
                        <div>
                            {interviewQuestions.length === 0 ? (
                                <div className="text-center">
                                    {selectedWeek ? (
                                        <>
                                            <p className="mb-4">Practice interview questions for topics from <strong>Week {selectedWeek.week}: {selectedWeek.title}</strong>.</p>
                                            <div className="flex justify-center items-center gap-4 mb-4">
                                                <span className="font-medium">Difficulty:</span>
                                                {(['Easy', 'Medium', 'Hard'] as const).map(d => (
                                                    <button key={d} onClick={() => setDifficulty(d)} className={`px-3 py-1 rounded-full text-sm ${difficulty === d ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>{d}</button>
                                                ))}
                                            </div>
                                            <button onClick={() => handleStartInterview(selectedWeek.topics)} disabled={isGeneratingInterview} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-blue-300">
                                                {isGeneratingInterview ? 'Generating...' : 'Start Interview'}
                                            </button>
                                        </>
                                    ) : (
                                        <p>Please select a week from the 'Active Roadmap' tab to start a mock interview.</p>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center">
                                    <p className="text-sm text-gray-500">Question {currentQuestionIndex + 1} of {interviewQuestions.length}</p>
                                    <p className="text-lg font-medium my-4 min-h-[6rem] flex items-center justify-center">{interviewQuestions[currentQuestionIndex].question}</p>
                                    
                                     <div className="my-4">
                                        <textarea 
                                            value={transcript}
                                            onChange={(e) => setTranscript(e.target.value)}
                                            placeholder="Your answer will be transcribed here..."
                                            className="w-full h-24 p-2 border rounded-md bg-gray-50"
                                        />
                                    </div>
                                    
                                    <div className="flex justify-center items-center gap-4">
                                         <button onClick={() => handlePlayAudio(interviewQuestions[currentQuestionIndex].question)} disabled={isPlayingAudio} className="p-3 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50">
                                            {isPlayingAudio ? <Spinner color="blue" /> : <VolumeIcon />}
                                        </button>
                                        <button onClick={handleRecordToggle} className={`p-3 rounded-full text-white ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
                                            <MicIcon />
                                        </button>
                                        {currentQuestionIndex < interviewQuestions.length - 1 ? (
                                            <button onClick={() => {
                                                if (isRecording) recognitionRef.current.stop();
                                                setCurrentQuestionIndex(prev => prev + 1);
                                                setTranscript('');
                                            }} className="bg-gray-200 px-4 py-2 rounded-md text-sm font-medium">Next Question</button>
                                        ) : (
                                            <button onClick={handleEndInterviewAndGetFeedback} className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700">End Interview & Get Feedback</button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
            
            {currentTab === 'History' && (
                <div className="bg-white p-8 rounded-lg shadow-sm">
                    <h3 className="text-xl font-semibold mb-4">Your Learning History</h3>
                    {!roadmap ? <div className="text-center py-12"><p>No roadmap history available yet.</p></div>
                    : (
                        <div>
                             <div className="mb-6 border rounded-lg p-4">
                                <h4 className="font-semibold mb-2">Progress Summary</h4>
                                <p><span className="font-bold text-blue-600">{progressStats.completed}</span> out of {progressStats.total} milestones completed.</p>
                                <p><span className="font-bold text-blue-600">{progressStats.total - progressStats.completed}</span> milestones remaining.</p>
                             </div>
                             <h4 className="font-semibold mb-2">Completed Milestones</h4>
                             <ul className="list-disc list-inside space-y-1">
                                {(roadmap.weeks || []).flatMap(w => w.milestones || []).filter(m => m.completed).map((m, i) => (
                                    <li key={i} className="text-gray-700">{m.title}</li>
                                ))}
                                {progressStats.completed === 0 && <p className="text-sm text-gray-500">No milestones completed yet. Keep going!</p>}
                             </ul>
                        </div>
                    )}
                </div>
            )}


        </div>
    );
};

// Icons
const BoltIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;
const Spinner = ({color = 'white'}: {color?: 'white' | 'blue'}) => <svg className={`animate-spin h-5 w-5 ${color === 'white' ? 'text-white' : 'text-blue-600'}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const PageSpinner = () => <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const VideoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 13.34v-2.68a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 2 10.66v2.68a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.73z"></path><polyline points="22 9 12 4 2 9"></polyline><line x1="12" y1="13.5" x2="12" y2="22"></line><line x1="12" y1="4" x2="12" y2="1"></line></svg>;
const BookIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v2H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v15H6.5A2.5 2.5 0 0 1 4 4.5z"></path></svg>;
const CodeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>;
const LinkIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.72"></path></svg>;
const VolumeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>;
const MicIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line></svg>;


export default RoadmapPage;