import { GoogleGenAI, Type, Modality } from '@google/genai';
import type { UserProfile, Roadmap, Question, Job, GapAnalysis, MockInterviewQuestion, InterviewFeedback } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Gemini API calls will fail.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const getAISuggestions = async (userProfile: UserProfile): Promise<Job[] | null> => {
    const prompt = `
        Based on this user profile, suggest 5 suitable job roles and companies.
        User Profile:
        - Skills: ${userProfile.skills.join(', ') || 'No skills listed'}
        - Degree: ${userProfile.degree || 'Not specified'}
        - Experience: ${userProfile.internships.length} internships.
        
        For each suggestion, provide a title, company, key requirements (as an array of strings), and an estimated match score (0-100).
        Also include status ('Eligible' or 'Partial Match'), skillsMatch (0-100), salary (e.g., '₹4.5L - ₹7L'), location (must be in India), experience (e.g., '0-2 years'), and minCGPA.
        The output must be a clean, parsable JSON array of objects. Do not use markdown.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        const suggestions = JSON.parse(response.text);
        // Add a random ID to mock suggestions
        return suggestions.map((job: Job, index: number) => ({ ...job, id: Date.now() + index }));
    } catch (error) {
        console.error("Error getting AI suggestions:", error);
        return null;
    }
};

export const performGapAnalysis = async (userProfile: UserProfile, company: string, role: string): Promise<GapAnalysis | null> => {
    const prompt = `
        Analyze the skill gap for a user wanting to become a ${role} at ${company}.
        User's skills: ${userProfile.skills.join(', ')}.
        
        Identify the typical skills required for this role at this company.
        Return a JSON object with three keys: 'requiredSkills', 'userSkills' (the ones from the list that match), and 'gapSkills' (the ones the user is missing).
        Each key should contain an array of strings. Do not use markdown.
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                        userSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                        gapSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['requiredSkills', 'userSkills', 'gapSkills']
                }
            }
        });
        return JSON.parse(response.text) as GapAnalysis;
    } catch (error) {
        console.error("Error performing gap analysis:", error);
        return null;
    }
};


export const generateLearningRoadmap = async (
    userProfile: UserProfile,
    targetRole: string,
    targetCompany: string,
    timeline: number,
    skillGaps?: string[] | null
): Promise<Roadmap | null> => {
    const prompt = `
        Based on the following user profile, create a personalized learning roadmap to become a ${targetRole} ${targetCompany ? `at ${targetCompany}` : ''} within ${timeline} days (~${Math.round(timeline / 30)} months).

        Current User Profile:
        - Skills: ${userProfile.skills.join(', ') || 'No skills listed'}
        - Degree: ${userProfile.degree || 'Not specified'} in ${userProfile.branch || 'Not specified'}
        - Experience: ${userProfile.internships.length} internships.
        
        ${skillGaps && skillGaps.length > 0 ? `The primary focus should be on closing these identified skill gaps: ${skillGaps.join(', ')}.` : ''}

        The roadmap should be structured weekly. For each week, provide a title for the week's focus and a few key milestones. Each milestone must have a title, a brief description, and a 'completed' field set to false.
        CRUCIALLY, each milestone must also have a 'resources' array. Each item in this array must be an object with two keys: 'title' (a descriptive string) and 'url' (a valid, public, and direct hyperlink to the learning material). For example: { "title": "Watch a beginner's guide to CSS Flexbox", "url": "https://www.youtube.com/watch?v=..." }. 
        CRITICAL: All provided URLs must be valid, publicly accessible, and lead directly to the described resource. Do not provide placeholder or broken links.

        Do not use markdown in the output. The output must be a JSON object that strictly follows the provided schema. Include a 'startDate' with today's date in ISO format.
    `;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        targetRole: { type: Type.STRING },
                        targetCompany: { type: Type.STRING },
                        timeline: { type: Type.NUMBER },
                        startDate: { type: Type.STRING },
                        weeks: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    week: { type: Type.NUMBER },
                                    title: { type: Type.STRING },
                                    milestones: {
                                        type: Type.ARRAY,
                                        items: {
                                            type: Type.OBJECT,
                                            properties: {
                                                title: { type: Type.STRING },
                                                description: { type: Type.STRING },
                                                resources: {
                                                    type: Type.ARRAY,
                                                    items: { 
                                                        type: Type.OBJECT,
                                                        properties: {
                                                            title: { type: Type.STRING },
                                                            url: { type: Type.STRING }
                                                        },
                                                        required: ['title', 'url']
                                                    }
                                                },
                                                completed: { type: Type.BOOLEAN }
                                            },
                                            required: ['title', 'description', 'resources', 'completed']
                                        }
                                    }
                                },
                                required: ['week', 'title', 'milestones']
                            }
                        }
                    },
                    required: ['targetRole', 'timeline', 'weeks', 'startDate']
                }
            }
        });

        const roadmapJson = JSON.parse(response.text);
        // Ensure startDate is set if model forgets
        if (!roadmapJson.startDate) {
            roadmapJson.startDate = new Date().toISOString();
        }
        return roadmapJson as Roadmap;

    } catch (error) {
        console.error("Error generating learning roadmap:", error);
        return null;
    }
};

export const generatePracticeTest = async (roadmap: Roadmap, topics: string[]): Promise<Question[] | null> => {
    const prompt = `
        Based on the following learning topics from a career roadmap for a ${roadmap.targetRole}: ${topics.join(', ')}.
        Generate a 10-question multiple-choice practice test to assess understanding of these specific concepts.

        The output must be a JSON array of objects, where each object represents a question and has "question", "options" (an array of 4 strings), and "correctAnswer" (one of the strings from options).
        Do not use markdown in the output. The JSON should be clean and directly parsable.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            question: { type: Type.STRING },
                            options: {
                                type: Type.ARRAY,
                                items: { type: Type.STRING }
                            },
                            correctAnswer: { type: Type.STRING }
                        },
                        required: ['question', 'options', 'correctAnswer']
                    }
                }
            }
        });

        const testJson = JSON.parse(response.text);
        return testJson as Question[];

    } catch (error) {
        console.error("Error generating practice test:", error);
        return null;
    }
};

export const generateInterviewQuestions = async (topics: string[], difficulty: string): Promise<MockInterviewQuestion[] | null> => {
    const prompt = `
        Generate 5 interview questions for a software engineer role based on these topics: ${topics.join(', ')}.
        The difficulty level should be ${difficulty}.
        The questions should be technical and behavioral.
        Return a JSON array of objects, where each object has a single key "question".
        Do not use markdown.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            question: { type: Type.STRING },
                        },
                        required: ['question'],
                    },
                },
            },
        });
        return JSON.parse(response.text) as MockInterviewQuestion[];
    } catch (error) {
        console.error("Error generating interview questions:", error);
        return null;
    }
};

export const getInterviewFeedback = async (questions: MockInterviewQuestion[]): Promise<InterviewFeedback | null> => {
    const questionText = questions.map((q, i) =>
        `Question ${i + 1}: ${q.question}\nUser's Answer: ${q.answer || "No answer provided."}`
    ).join('\n\n');

    const prompt = `
        As an expert technical interviewer, provide personalized feedback on the user's answers to the following interview questions.
        Analyze each answer for technical accuracy, clarity, and completeness.
        
        ${questionText}

        Based on this entire interview, provide a final JSON object with constructive feedback. The object should have three keys:
        1. 'overallSummary': A brief summary of the user's performance, highlighting their general approach.
        2. 'strengths': An array of strings describing what the user did well in their specific answers (e.g., "Correctly identified the time complexity in question 2.").
        3. 'areasForImprovement': An array of strings with actionable tips for improvement based on their answers (e.g., "For question 1, consider mentioning edge cases like...").

        The output must be a clean, parsable JSON object. Do not use markdown.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        overallSummary: { type: Type.STRING },
                        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                        areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['overallSummary', 'strengths', 'areasForImprovement'],
                },
            },
        });
        return JSON.parse(response.text) as InterviewFeedback;
    } catch (error) {
        console.error("Error generating interview feedback:", error);
        return null;
    }
};


export const generateSpeech = async (text: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};