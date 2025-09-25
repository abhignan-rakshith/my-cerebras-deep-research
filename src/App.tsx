import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Eye, EyeOff, Menu, X, Copy, Download, Check } from 'lucide-react';
import './styles.css';
import { ResearchAPI, ResearchResult, LayerSummary, ResearchSource, ProgressUpdate, AgentConfig } from './api';
import { JSX } from 'react/jsx-runtime';

const App = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('activity'); // Default to activity tab
  const [hasSearched, setHasSearched] = useState(false);
  const [currentSearch, setCurrentSearch] = useState('');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [showTimeoutPopup, setShowTimeoutPopup] = useState(false);
  const [searchStartTime, setSearchStartTime] = useState<Date | null>(null);
  const [isResearching, setIsResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<ResearchResult | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [currentStage, setCurrentStage] = useState<string>('');
  const [currentQuery, setCurrentQuery] = useState<string>('');
  const [sourcesFound, setSourcesFound] = useState<number>(0);
  const [realtimeSources, setRealtimeSources] = useState<ResearchSource[]>([]);
  
  // Mobile sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Copy/Export functionality state
  const [showCopiedFeedback, setShowCopiedFeedback] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  // Add touch handling for swipe gestures
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchStartY, setTouchStartY] = useState(0);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Handle touch start for swipe gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
  };

  // Handle touch end for swipe gestures
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartX || !touchStartY) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const deltaX = touchStartX - touchEndX;
    const deltaY = touchStartY - touchEndY;
    
    // Only close if it's a horizontal swipe (not vertical scroll)
    if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX > 50) {
      setIsMobileSidebarOpen(false);
    }
  };

  // Close mobile sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setIsMobileSidebarOpen(false);
      }
    };

    if (isMobileSidebarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Prevent body scroll when sidebar is open
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'unset';
    };
  }, [isMobileSidebarOpen]);
  
  // BYOK - API Key Management
  const [exaApiKey, setExaApiKey] = useState('');
  const [cerebrasApiKey, setCerebrasApiKey] = useState('');
  const [showExaKey, setShowExaKey] = useState(false);
  const [showCerebrasKey, setShowCerebrasKey] = useState(false);
  const [apiKeysConfigured, setApiKeysConfigured] = useState(false);

  // Model Selection
  const [selectedModel, setSelectedModel] = useState('llama-3.3-70b');

  // Agent Configuration System

  const defaultAgentConfigs: AgentConfig[] = [
    {
      id: 1,
      name: "Core Researcher",
      specialization: "Core concepts and fundamental principles",
      description: "Focuses on foundational knowledge, definitions, and basic principles",
      enabled: true
    },
    {
      id: 2,
      name: "Innovation Tracker",
      specialization: "Latest developments and recent breakthroughs",
      description: "Tracks recent advances, cutting-edge research, and emerging discoveries",
      enabled: true
    },
    {
      id: 3,
      name: "Market Analyst",
      specialization: "Key players, companies, and market dynamics",
      description: "Analyzes industry leaders, competitive landscape, and market trends",
      enabled: true
    },
    {
      id: 4,
      name: "Future Strategist",
      specialization: "Future implications and emerging trends",
      description: "Explores potential outcomes, predictions, and long-term implications",
      enabled: true
    },
    {
      id: 5,
      name: "Technical Expert",
      specialization: "Technical implementation and methodologies",
      description: "Examines technical approaches, tools, frameworks, and implementation details",
      enabled: false
    },
    {
      id: 6,
      name: "Case Study Specialist",
      specialization: "Case studies and real-world applications",
      description: "Reviews practical examples, use cases, and real-world implementations",
      enabled: false
    },
    {
      id: 7,
      name: "Critical Analyst",
      specialization: "Challenges, limitations, and criticisms",
      description: "Identifies problems, limitations, criticisms, and areas for improvement",
      enabled: false
    },
    {
      id: 8,
      name: "Comparative Researcher",
      specialization: "Comparative analysis and alternatives",
      description: "Compares different approaches, alternatives, and competing solutions",
      enabled: false
    },
    {
      id: 9,
      name: "Historical Contextualist",
      specialization: "Historical context and evolution",
      description: "Traces development history, evolution, and historical significance",
      enabled: false
    },
    {
      id: 10,
      name: "Policy Analyst",
      specialization: "Regulatory, ethical, and societal impact",
      description: "Examines regulations, ethics, social implications, and policy considerations",
      enabled: false
    }
  ];

  const [agentConfigs, setAgentConfigs] = useState<AgentConfig[]>(defaultAgentConfigs);
  const [agentCount, setAgentCount] = useState(4);

  // Admin Access Control
  const [showSecretPrompt, setShowSecretPrompt] = useState(true);
  const [secretCode, setSecretCode] = useState('');
  const [isAdminAccess, setIsAdminAccess] = useState(false);
  const [secretError, setSecretError] = useState('');
  
  // Activity timeline - each action becomes a tab
  const [activityTabs, setActivityTabs] = useState<Array<{
    id: string;
    title: string;
    content: string;
    timestamp: Date;
    type: 'query' | 'sources' | 'processing' | 'complete' | 'error';
    agentId?: string;
    duration?: number;
    status?: 'active' | 'completed' | 'failed';
    details?: {
      progress?: number;
      sourcesFound?: number;
      currentStep?: string;
      estimatedRemaining?: number;
    };
  }>>([]);
  
  // Last activity time for timer reset
  const [lastActivityTime, setLastActivityTime] = useState<Date | null>(null);
  
  // Track last added tab type to prevent duplicates
  const lastAddedTabType = useRef<string | null>(null);
  
  
  // Add new state for enhanced visibility
  const [agentStatuses, setAgentStatuses] = useState<{[key: string]: {
    status: 'waiting' | 'active' | 'completed' | 'failed';
    progress: number;
    currentStep: string;
    sourcesFound: number;
    startTime?: Date;
    endTime?: Date;
  }}>({});
  
  const [overallHealth, setOverallHealth] = useState<{
    exaApi: 'healthy' | 'degraded' | 'failed';
    cerebrasApi: 'healthy' | 'degraded' | 'failed';
    lastUpdate: Date | null;
  }>({
    exaApi: 'healthy',
    cerebrasApi: 'healthy',
    lastUpdate: null
  });
  
  // Available Cerebras models
  const availableModels = [
    {
      id: 'llama-3.3-70b',
      name: 'Llama 3.3 70B',
      description: 'Most capable, best for complex analysis',
      recommended: true
    },
    {
      id: 'llama-3.1-8b',
      name: 'Llama 3.1 8B',
      description: 'Fastest, good for simple tasks',
      recommended: false
    },
    {
      id: 'qwen-3-32b',
      name: 'Qwen 3 32B',
      description: 'Balanced performance and speed',
      recommended: false
    },
    {
      id: 'llama-4-scout-17b-16e-instruct',
      name: 'Llama 4 Scout 17B',
      description: 'Experimental model with advanced capabilities',
      recommended: false
    }
  ];

  // Research settings - optimized for 40-50+ sources
  const maxLayers = 4;
  const sourcesPerLayer = 20;

  const questions = [
    "What are the most promising approaches to fusion energy?",
    "What are the latest developments in quantum computing?", 
    "How can AI help solve climate change challenges?"
  ];

  // Load API keys and check admin access on component mount
  useEffect(() => {
    // Check if user has previous admin access
    const savedAdminAccess = localStorage.getItem('admin_access');

    if (savedAdminAccess === 'true') {
      // User has admin access, auto-load environment variables
      setIsAdminAccess(true);
      setShowSecretPrompt(false);

      const envExaKey = import.meta.env.VITE_EXA_API_KEY;
      const envCerebrasKey = import.meta.env.VITE_CEREBRAS_API_KEY;

      if (envExaKey && envCerebrasKey) {
        setExaApiKey(envExaKey);
        setCerebrasApiKey(envCerebrasKey);
        setApiKeysConfigured(true);
        ResearchAPI.setApiKeys(envExaKey, envCerebrasKey);
      }
    } else if (savedAdminAccess === 'false') {
      // User explicitly chose public access, skip secret prompt
      setIsAdminAccess(false);
      setShowSecretPrompt(false);

      // Load from localStorage only
      const savedExaKey = localStorage.getItem('exa_api_key');
      const savedCerebrasKey = localStorage.getItem('cerebras_api_key');

      if (savedExaKey) setExaApiKey(savedExaKey);
      if (savedCerebrasKey) setCerebrasApiKey(savedCerebrasKey);

      const configured = !!(savedExaKey && savedCerebrasKey);
      setApiKeysConfigured(configured);

      if (configured) {
        ResearchAPI.setApiKeys(savedExaKey!, savedCerebrasKey!);
      }
    } else {
      // First time user, show secret prompt
      setShowSecretPrompt(true);
    }

    // Load selected model from localStorage
    const savedModel = localStorage.getItem('cerebras_model');
    if (savedModel) {
      setSelectedModel(savedModel);
    }

    // Load agent configuration from localStorage
    const savedAgentConfig = localStorage.getItem('agent_config');
    if (savedAgentConfig) {
      try {
        const parsedConfig = JSON.parse(savedAgentConfig);
        if (Array.isArray(parsedConfig) && parsedConfig.length > 0) {
          setAgentConfigs(parsedConfig);
          // Calculate agent count from enabled agents
          const enabledCount = parsedConfig.filter((agent: AgentConfig) => agent.enabled).length;
          setAgentCount(enabledCount);
        }
      } catch (error) {
        console.warn('Invalid agent config in localStorage, using defaults');
      }
    }
  }, []);

  // Save API keys to localStorage when they change
  const handleExaKeyChange = (key: string) => {
    setExaApiKey(key);
    if (key.trim()) {
      localStorage.setItem('exa_api_key', key.trim());
    } else {
      localStorage.removeItem('exa_api_key');
    }
    updateApiKeysConfigured(key, cerebrasApiKey);
  };

  const handleCerebrasKeyChange = (key: string) => {
    setCerebrasApiKey(key);
    if (key.trim()) {
      localStorage.setItem('cerebras_api_key', key.trim());
    } else {
      localStorage.removeItem('cerebras_api_key');
    }
    updateApiKeysConfigured(exaApiKey, key);
  };

  const updateApiKeysConfigured = (exaKey: string, cerebrasKey: string) => {
    const configured = !!(exaKey.trim() && cerebrasKey.trim());
    setApiKeysConfigured(configured);

    // Update the ResearchAPI with the new keys
    ResearchAPI.setApiKeys(exaKey.trim(), cerebrasKey.trim());
  };

  // Handle model selection change
  const handleModelChange = (model: string) => {
    setSelectedModel(model);
    localStorage.setItem('cerebras_model', model);
  };

  // Agent Configuration Management
  const handleAgentToggle = (agentId: number) => {
    const updatedConfigs = agentConfigs.map(agent =>
      agent.id === agentId ? { ...agent, enabled: !agent.enabled } : agent
    );
    setAgentConfigs(updatedConfigs);

    // Update agent count
    const enabledCount = updatedConfigs.filter(agent => agent.enabled).length;
    setAgentCount(enabledCount);

    // Save to localStorage
    localStorage.setItem('agent_config', JSON.stringify(updatedConfigs));
  };

  const handleAgentCountChange = (count: number) => {
    // Enable first 'count' agents and disable the rest
    const updatedConfigs = agentConfigs.map((agent, index) => ({
      ...agent,
      enabled: index < count
    }));
    setAgentConfigs(updatedConfigs);
    setAgentCount(count);

    // Save to localStorage
    localStorage.setItem('agent_config', JSON.stringify(updatedConfigs));
  };

  const resetAgentConfig = () => {
    setAgentConfigs(defaultAgentConfigs);
    setAgentCount(4);
    localStorage.setItem('agent_config', JSON.stringify(defaultAgentConfigs));
  };

  // Get enabled agents for research
  const getEnabledAgents = () => {
    return agentConfigs.filter(agent => agent.enabled);
  };

  // Handle secret code verification
  const handleSecretCodeSubmit = () => {
    const adminSecret = import.meta.env.VITE_ADMIN_SECRET;

    if (secretCode.trim() === adminSecret && adminSecret) {
      setIsAdminAccess(true);
      setShowSecretPrompt(false);
      setSecretError('');

      // Load admin API keys from environment variables
      const envExaKey = import.meta.env.VITE_EXA_API_KEY;
      const envCerebrasKey = import.meta.env.VITE_CEREBRAS_API_KEY;

      if (envExaKey && envCerebrasKey) {
        setExaApiKey(envExaKey);
        setCerebrasApiKey(envCerebrasKey);
        setApiKeysConfigured(true);
        ResearchAPI.setApiKeys(envExaKey, envCerebrasKey);

        // Save to localStorage for settings display
        localStorage.setItem('exa_api_key', envExaKey);
        localStorage.setItem('cerebras_api_key', envCerebrasKey);
        localStorage.setItem('admin_access', 'true');
      }
    } else {
      setSecretError('Invalid secret code');
    }
  };

  // Handle continuing without secret code (public access)
  const handleContinueWithoutCode = () => {
    setIsAdminAccess(false);
    setShowSecretPrompt(false);
    localStorage.setItem('admin_access', 'false');
  };

  // Handle Enter key press for secret code
  const handleSecretKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSecretCodeSubmit();
    }
  };

  const addActivityTab = (
    title: string, 
    content: string, 
    type: 'query' | 'sources' | 'processing' | 'complete' | 'error',
    options?: {
      agentId?: string;
      status?: 'active' | 'completed' | 'failed';
      details?: {
        progress?: number;
        sourcesFound?: number;
        currentStep?: string;
        estimatedRemaining?: number;
      };
    }
  ) => {
    const newTab = {
      id: Date.now().toString(),
      title,
      content,
      timestamp: new Date(),
      type,
      agentId: options?.agentId,
      status: options?.status || 'active',
      details: options?.details
    };
    setActivityTabs(prev => [newTab, ...prev]); // Add to top (newest first)
    setLastActivityTime(new Date());
    setTimeLeft(180); // Reset timer on each activity
    lastAddedTabType.current = type; // Track the type we just added
  };

  const handleSearch = async () => {
    if (searchQuery.trim() && !isResearching) {
      const query = searchQuery.trim();
      setCurrentSearch(query);
      setHasSearched(true);
      setProgress(0);
      setTimeLeft(180);
      setShowTimeoutPopup(false);
      setSearchStartTime(new Date());
      setLastActivityTime(new Date());
      setSearchQuery('');
      setIsResearching(true);
      setResearchResult(null);
      setResearchError(null);
      setCurrentStage('');
      setCurrentQuery('');
      setSourcesFound(0);
      setRealtimeSources([]);
      setActivityTabs([]); // Clear previous activity
      lastAddedTabType.current = null; // Reset tracking
      
      // Switch to activity tab when research starts
      setActiveTab('activity');

      // Add initial query tab
      addActivityTab('Starting Research', `"${query}"`, 'query');

      try {
        console.log('🔬 Starting real research for:', query);
        
        const result = await ResearchAPI.performResearch({
          query,
          max_layers: maxLayers,
          sources_per_layer: sourcesPerLayer,
          agents: getEnabledAgents()
        }, (update: ProgressUpdate) => {
          // Reset timer on each update
          setLastActivityTime(new Date());
          setTimeLeft(180);
          
          // Real-time progress updates
          setCurrentStage(update.stage);
          setCurrentQuery(update.query);
          setSourcesFound(update.total_sources);
          setProgress(update.progress_percent);
          
          // Use activity updates from the API if available
          if (update.activity_updates && update.activity_updates.length > 0) {
            // Replace activity tabs with new ones from API (already sorted newest first)
            setActivityTabs(update.activity_updates.map(activity => ({
              id: activity.id,
              title: activity.title,
              content: activity.content,
              timestamp: new Date(activity.timestamp),
              type: activity.type
            })));
          }
          
          // Update sources in real-time from streaming_sources (newest at top)
          if (update.streaming_sources && update.streaming_sources.length > 0) {
            setRealtimeSources(update.streaming_sources.map(source => ({
              url: source.url,
              title: source.title,
              content: source.snippet, // Use snippet as content for now
              word_count: source.snippet.length,
              exa_score: 0.8,
              layer: 1,
              query_used: "",
              relevance_score: 0.8,
              domain: source.domain
            })));
          }
          
          // Also update from final result if available (fallback)
          if (update.final_result?.all_sources && update.final_result.all_sources.length > 0) {
            setRealtimeSources(prev => {
              const newSources = update.final_result!.all_sources.filter(
                newSource => !prev.some(existingSource => existingSource.url === newSource.url)
              );
              return [...newSources, ...prev]; // Add new sources at top
            });
          }
        });

        console.log('✅ Research completed:', result);
        setResearchResult(result);
        setRealtimeSources(result.all_sources);
        setProgress(100);
        setIsResearching(false);
        
      } catch (error) {
        console.error('❌ Research failed:', error);
        setResearchError(error instanceof Error ? error.message : 'Research failed');
        setIsResearching(false);
        setShowTimeoutPopup(true);
        addActivityTab('Error', error instanceof Error ? error.message : 'Research failed', 'error');
      }
    }
  };

  // Helper function to immediately search with a suggested question
  const handleSuggestedSearch = async (question: string) => {
    if (!isResearching) {
      setSearchQuery(question);

      const query = question.trim();
      setCurrentSearch(query);
      setHasSearched(true);
      setProgress(0);
      setTimeLeft(180);
      setShowTimeoutPopup(false);
      setSearchStartTime(new Date());
      setLastActivityTime(new Date());
      setSearchQuery('');
      setIsResearching(true);
      setResearchResult(null);
      setResearchError(null);
      setCurrentStage('');
      setCurrentQuery('');
      setSourcesFound(0);
      setRealtimeSources([]);
      setActivityTabs([]); // Clear previous activity
      lastAddedTabType.current = null; // Reset tracking
      
      // Switch to activity tab when research starts
      setActiveTab('activity');

      // Add initial query tab
      addActivityTab('Starting Research', `"${query}"`, 'query');

      try {
        console.log('🔬 Starting real research for:', query);
        
        const result = await ResearchAPI.performResearch({
          query,
          max_layers: maxLayers,
          sources_per_layer: sourcesPerLayer,
          agents: getEnabledAgents()
        }, (update: ProgressUpdate) => {
          // Reset timer on each update
          setLastActivityTime(new Date());
          setTimeLeft(180);
          
          // Real-time progress updates
          setCurrentStage(update.stage);
          setCurrentQuery(update.query);
          setSourcesFound(update.total_sources);
          setProgress(update.progress_percent);
          
          // Use activity updates from the API if available
          if (update.activity_updates && update.activity_updates.length > 0) {
            // Replace activity tabs with new ones from API (already sorted newest first)
            setActivityTabs(update.activity_updates.map(activity => ({
              id: activity.id,
              title: activity.title,
              content: activity.content,
              timestamp: new Date(activity.timestamp),
              type: activity.type,
              status: activity.type === 'processing' ? 'active' : activity.type === 'error' ? 'failed' : 'completed',
              details: {
                progress: update.progress_percent,
                sourcesFound: update.sources_found,
                currentStep: update.stage
              }
            })));
          }
          
          // Update overall health based on successful updates
          setOverallHealth(prev => ({
            ...prev,
            exaApi: 'healthy',
            cerebrasApi: 'healthy',
            lastUpdate: new Date()
          }));
          
          // Update sources in real-time from streaming_sources (newest at top)
          if (update.streaming_sources && update.streaming_sources.length > 0) {
            setRealtimeSources(update.streaming_sources.map(source => ({
              url: source.url,
              title: source.title,
              content: source.snippet, // Use snippet as content for now
              word_count: source.snippet.length,
              exa_score: 0.8,
              layer: 1,
              query_used: "",
              relevance_score: 0.8,
              domain: source.domain
            })));
          }
          
          // Also update from final result if available (fallback)
          if (update.final_result?.all_sources && update.final_result.all_sources.length > 0) {
            setRealtimeSources(prev => {
              const newSources = update.final_result!.all_sources.filter(
                newSource => !prev.some(existingSource => existingSource.url === newSource.url)
              );
              return [...newSources, ...prev]; // Add new sources at top
            });
          }
        });

        console.log('✅ Research completed:', result);
        setResearchResult(result);
        setRealtimeSources(result.all_sources);
        setProgress(100);
        setIsResearching(false);
        
      } catch (error) {
        console.error('❌ Research failed:', error);
        setResearchError(error instanceof Error ? error.message : 'Research failed');
        setIsResearching(false);
        setShowTimeoutPopup(true);
        addActivityTab('Error', error instanceof Error ? error.message : 'Research failed', 'error');
      }
    }
  };

  // Copy research result to clipboard
  const handleCopyResult = async () => {
    if (!researchResult) return;

    const formattedContent = `# ${researchResult.original_query}

${researchResult.final_synthesis}

---
**Research Summary:**
- Based on ${researchResult.total_sources} sources
- Research time: ${researchResult.research_time.toFixed(1)}s
- Completed: ${new Date(researchResult.timestamp).toLocaleString()}

**Sources:**
${researchResult.all_sources.map((source, index) =>
  `${index + 1}. [${source.title}](${source.url})`
).join('\n')}`;

    try {
      await navigator.clipboard.writeText(formattedContent);
      setShowCopiedFeedback(true);
      setTimeout(() => setShowCopiedFeedback(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = formattedContent;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setShowCopiedFeedback(true);
      setTimeout(() => setShowCopiedFeedback(false), 2000);
    }
  };

  // Export research result as file
  const handleExportResult = async (format: 'markdown' | 'pdf') => {
    if (!researchResult) return;

    setIsExporting(true);

    try {
      const formattedContent = `# ${researchResult.original_query}

${researchResult.final_synthesis}

---

## Research Summary

- **Original Query:** ${researchResult.original_query}
- **Research Type:** ${researchResult.topic_type}
- **Total Sources:** ${researchResult.total_sources}
- **Research Time:** ${researchResult.research_time.toFixed(1)} seconds
- **Completed:** ${new Date(researchResult.timestamp).toLocaleString()}

${researchResult.source_utilization ? `## Source Utilization Analysis

- **Sources Used:** ${researchResult.source_utilization.sourcesUsed}/${researchResult.source_utilization.totalSources}
- **Utilization Score:** ${(researchResult.source_utilization.utilizationScore * 100).toFixed(1)}%
- **Domains Found:** ${researchResult.source_utilization.domainsFound.length}
- **Citation Status:** ${researchResult.source_utilization.foundCitations ? 'Citations Found' : 'Clean'}

` : ''}## Sources

${researchResult.all_sources.map((source, index) =>
  `${index + 1}. **[${source.title}](${source.url})**
   - Domain: ${source.domain}
   - Relevance Score: ${source.relevance_score.toFixed(2)}
   - Word Count: ${source.word_count}
   - Query Used: "${source.query_used}"

`).join('')}

---

*Generated by Abhi's Deep Research - ${new Date().toISOString()}*`;

      if (format === 'markdown') {
        const blob = new Blob([formattedContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `research-${researchResult.original_query.replace(/[^a-z0-9]/gi, '-').toLowerCase().substring(0, 50)}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (format === 'pdf') {
        // Create a formatted HTML version for PDF export
        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>${researchResult.original_query}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; color: #333; }
    h1 { color: #00ff41; border-bottom: 2px solid #00cc33; padding-bottom: 10px; }
    h2 { color: #00cc33; margin-top: 30px; }
    h3 { color: #666; }
    a { color: #00ff41; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .metadata { background: #f5f5f5; padding: 15px; border-left: 4px solid #00ff41; margin: 20px 0; }
    .source { margin-bottom: 20px; padding: 10px; border-left: 3px solid #00cc33; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; font-size: 0.9em; color: #666; }
    @media print { body { color: black; } h1, h2 { color: black; } .metadata { background: white; border-left: 4px solid black; } }
  </style>
</head>
<body>
  ${formattedContent.replace(/^# /gm, '<h1>').replace(/^## /gm, '</h1><h2>').replace(/^### /gm, '</h2><h3>').replace(/\n\n/g, '</h3></p><p>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>').replace(/---/g, '<hr>') + '</p>'}
</body>
</html>`;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(htmlContent);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
          }, 250);
        }
      }
    } catch (error) {
      console.error('Failed to export:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Check API health on mount and show notification if needed
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const healthResult = await ResearchAPI.checkHealth();
        setApiHealthy(healthResult.status === 'healthy');
        
        // Update overall health status
        setOverallHealth(prev => ({
          ...prev,
          exaApi: healthResult.status === 'healthy' ? 'healthy' : 'degraded',
          cerebrasApi: healthResult.status === 'healthy' ? 'healthy' : 'degraded',
          lastUpdate: new Date()
        }));
      } catch (error) {
        setApiHealthy(false);
        setOverallHealth(prev => ({
          ...prev,
          exaApi: 'failed',
          cerebrasApi: 'failed',
          lastUpdate: new Date()
        }));
      }
    };
    checkHealth();
    
  }, [apiKeysConfigured]);

  // No fake progress animation - progress is updated only via real API updates

  // Enhanced activity monitoring with stuck detection
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isResearching && timeLeft > 0 && !showTimeoutPopup && !researchResult) {
      interval = setInterval(() => {
        const now = new Date();
        const lastActivity = lastActivityTime || searchStartTime;
        
        if (lastActivity) {
          const timeSinceActivity = now.getTime() - lastActivity.getTime();
          
          // If no activity for 20+ seconds, add a "waiting" indicator
          if (timeSinceActivity > 20000 && timeSinceActivity < 30000) {
            const waitingTabExists = activityTabs.some(tab => tab.id === 'waiting_indicator');
            if (!waitingTabExists) {
              addActivityTab(
                'System Status',
                'Waiting for API response... This may take a moment.',
                'processing',
                {
                  status: 'active',
                  details: {
                    currentStep: 'Waiting for external API',
                    estimatedRemaining: 60
                  }
                }
              );
            }
          }
          
          // If no activity for 40+ seconds, show potential stuck warning
          if (timeSinceActivity > 40000 && timeSinceActivity < 50000) {
            const stuckTabExists = activityTabs.some(tab => tab.id === 'stuck_warning');
            if (!stuckTabExists) {
              addActivityTab(
                'Extended Wait Time',
                'This is taking longer than usual. The system is still working...',
                'processing',
                {
                  status: 'active',
                  details: {
                    currentStep: 'Processing complex request',
                    estimatedRemaining: 120
                  }
                }
              );
              
              // Update health status to degraded
              setOverallHealth(prev => ({
                ...prev,
                exaApi: 'degraded',
                cerebrasApi: 'degraded',
                lastUpdate: new Date()
              }));
            }
          }
        }
        
        // Only count down if no activity in the last 2 seconds
        if (!lastActivity || now.getTime() - lastActivity.getTime() > 2000) {
          setTimeLeft(prev => {
            if (prev <= 1) {
              setShowTimeoutPopup(true);
              setIsResearching(false);
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isResearching, timeLeft, showTimeoutPopup, researchResult, lastActivityTime, searchStartTime, activityTabs]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatActivityTime = (date: Date | null) => {
    if (!date) return '07:27 PM';
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    }).replace(/^0/, '');
  };

  const formatMarkdownText = (text: string) => {
    // First handle markdown headings by converting them to proper HTML structure
    const processMarkdown = (input: string) => {
      // Convert markdown to structured content
      const lines = input.split('\n');
      const processedLines = [];
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Handle headings
        if (line.startsWith('### ')) {
          processedLines.push({
            type: 'h3',
            content: line.substring(4).trim()
          });
        } else if (line.startsWith('## ')) {
          processedLines.push({
            type: 'h2', 
            content: line.substring(3).trim()
          });
        } else if (line.startsWith('# ')) {
          processedLines.push({
            type: 'h1',
            content: line.substring(2).trim()
          });
        } else if (line.trim() === '') {
          processedLines.push({
            type: 'break',
            content: ''
          });
        } else {
          processedLines.push({
            type: 'text',
            content: line
          });
        }
      }
      
      return processedLines;
    };

    const processedContent = processMarkdown(text);
    
    // Convert to JSX elements
    const elements: JSX.Element[] = [];
    let textBuffer: string[] = [];
    let key = 0;
    
    const flushTextBuffer = () => {
      if (textBuffer.length > 0) {
        const textContent = textBuffer.join('\n');
        elements.push(
          <div key={`text-${key++}`} className="mb-4 text-sm font-light font-['Space_Grotesk'] leading-relaxed">
            {formatInlineMarkdown(textContent)}
          </div>
        );
        textBuffer = [];
      }
    };
    
    processedContent.forEach((item, index) => {
      if (item.type === 'h1') {
        flushTextBuffer();
        elements.push(
          <h1 key={`h1-${key++}`} className="text-2xl font-bold font-['Space_Grotesk'] leading-tight mb-6 mt-8 text-white">
            {item.content}
          </h1>
        );
      } else if (item.type === 'h2') {
        flushTextBuffer();
        elements.push(
          <h2 key={`h2-${key++}`} className="text-xl font-semibold font-['Space_Grotesk'] leading-tight mb-4 mt-6 text-white">
            {item.content}
          </h2>
        );
      } else if (item.type === 'h3') {
        flushTextBuffer();
        elements.push(
          <h3 key={`h3-${key++}`} className="text-lg font-medium font-['Space_Grotesk'] leading-tight mb-3 mt-5 text-white">
            {item.content}
          </h3>
        );
      } else if (item.type === 'break') {
        // Don't add breaks to text buffer, just flush if there's content
        if (textBuffer.length > 0) {
          flushTextBuffer();
        }
      } else if (item.type === 'text' && item.content.trim()) {
        textBuffer.push(item.content);
      }
    });
    
    // Flush any remaining text
    flushTextBuffer();
    
    return elements;
  };

  const formatInlineMarkdown = (text: string) => {
    // Handle bold text and other inline formatting
    const parts = [];
    let currentIndex = 0;
    
    // Find all **text** patterns for bold
    const boldRegex = /\*\*(.*?)\*\*/g;
    let match;
    
    while ((match = boldRegex.exec(text)) !== null) {
      // Add text before the match
      if (match.index > currentIndex) {
        parts.push(
          <span key={`text-${currentIndex}`}>
            {text.slice(currentIndex, match.index)}
          </span>
        );
      }
      
      // Add the bold text
      parts.push(
        <strong key={`bold-${match.index}`} className="font-semibold text-white">
          {match[1]}
        </strong>
      );
      
      currentIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (currentIndex < text.length) {
      parts.push(
        <span key={`text-${currentIndex}`}>
          {text.slice(currentIndex)}
        </span>
      );
    }
    
    // Handle line breaks within the text
    return parts.map((part, index) => {
      if (typeof part.props?.children === 'string') {
        return (
          <span key={part.key || index}>
            {part.props.children.split('\n').map((line: string, lineIndex: number) => (
              <span key={lineIndex}>
                {line}
                {lineIndex < part.props.children.split('\n').length - 1 && <br />}
              </span>
            ))}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="h-screen w-full relative bg-black overflow-hidden">
      {/* Animated Background Gradients */}
      <div className="w-16 sm:w-24 md:w-32 lg:w-36 h-[400px] sm:h-[600px] md:h-[700px] lg:h-[774.82px] right-[-30px] sm:right-[-100px] md:right-[-150px] lg:right-[-200px] top-[-50px] sm:top-[-70px] absolute origin-top-left rotate-[25.32deg] bg-gradient-to-b from-[#00ff41]/25 to-[#00cc33]/0 blur-2xl" />
      <div className="w-4 sm:w-6 md:w-8 lg:w-12 h-[400px] sm:h-[600px] md:h-[700px] lg:h-[842.55px] right-[5px] sm:right-[10px] md:right-[-50px] lg:right-[-120px] top-[-100px] sm:top-[-143px] absolute origin-top-left rotate-[25.32deg] bg-gradient-to-b from-[#00ff41]/30 to-[#00cc33]/0 blur-[20px]" />
      <div className="w-16 sm:w-24 md:w-32 lg:w-36 h-[400px] sm:h-[600px] md:h-[700px] lg:h-[842.55px] right-[100px] sm:right-[150px] md:right-[100px] lg:right-[60px] top-[-150px] sm:top-[-219.39px] absolute origin-top-left rotate-[25.32deg] bg-gradient-to-b from-[#00ff41]/25 to-[#00cc33]/0 blur-2xl" />
      <div className="w-[300px] sm:w-[400px] md:w-[500px] lg:w-[642.87px] h-[500px] sm:h-[700px] md:h-[800px] lg:h-[895.30px] left-[10%] sm:left-[15%] md:left-[30%] lg:left-[962.30px] top-[-100px] sm:top-[-186px] absolute origin-top-left rotate-[25.32deg] bg-gradient-to-br from-[#00ff41]/10 to-[#00cc33]/0 blur-3xl" />

      {/* Navigation */}
      <div className="w-full px-4 sm:px-6 md:px-12 lg:px-24 py-3 md:py-4 left-0 top-0 absolute bg-white/0 border-b border-white/10 backdrop-blur-[50px] flex justify-between items-center overflow-hidden z-40">
        <div className="text-white/95 text-lg md:text-xl font-medium font-space-grotesk leading-tight">
          Abhi's Deep Research
        </div>
        
        {/* Mobile menu button */}
        <button
          onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className="md:hidden p-3 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all duration-200 active:scale-95"
          aria-label={isMobileSidebarOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileSidebarOpen}
        >
          {isMobileSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        
        {/* Desktop status indicators */}
        <div className="hidden md:flex justify-start items-center gap-2 lg:gap-4">
          {!apiKeysConfigured && (
            <div className="flex items-center gap-2 px-2 lg:px-3 py-1.5 bg-gradient-to-b from-red-500/20 to-red-600/10 rounded-lg border border-red-500/30">
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
              <div className="text-red-300 text-xs font-medium font-space-grotesk">
                Configure API Keys
              </div>
            </div>
          )}
          {/* {apiKeysConfigured && (
            <div className="flex items-center gap-2 px-2 lg:px-3 py-1.5 bg-gradient-to-b from-green-500/20 to-green-600/10 rounded-lg border border-green-500/30">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <div className="text-green-300 text-xs font-medium font-space-grotesk">
                API Keys Ready
              </div>
            </div>
          )} */}
        </div>
        
        {/* Invisible spacer for balance on desktop */}
        <div className="hidden md:block text-white/0 text-lg md:text-xl font-medium font-space-grotesk leading-tight">
          Abhi's Deep Research
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity duration-300 ease-in-out"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <div 
            ref={sidebarRef}
            className="fixed right-0 top-0 h-full w-[85vw] max-w-sm bg-gradient-to-br from-[#00ff41]/15 via-[#00ff41]/5 to-[#00cc33]/10 backdrop-blur-[25px] border-l border-white/30 z-50 transform transition-transform duration-300 ease-in-out"
            style={{
              transform: isMobileSidebarOpen ? 'translateX(0)' : 'translateX(100%)',
            }}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="flex flex-col h-full">
              {/* Mobile sidebar header */}
              <div className="flex justify-between items-center p-4 pt-20 border-b border-white/10">
                <h2 className="text-white text-xl font-semibold font-space-grotesk">Menu</h2>
                <button 
                  onClick={() => setIsMobileSidebarOpen(false)} 
                  className="p-2 text-white/70 hover:text-white transition-colors duration-200 active:scale-95"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              {/* Mobile status indicator */}
              <div className="p-4 border-b border-white/10">
                {!apiKeysConfigured && (
                  <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-red-500/20 to-red-600/15 rounded-xl border border-red-500/30">
                    <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse flex-shrink-0"></div>
                    <div className="text-red-300 text-sm font-medium font-space-grotesk">
                      Configure API Keys
                    </div>
                  </div>
                )}
                {apiKeysConfigured && (
                  <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-green-500/20 to-green-600/15 rounded-xl border border-green-500/30">
                    <div className="w-3 h-3 bg-green-400 rounded-full flex-shrink-0"></div>
                    <div className="text-green-300 text-sm font-medium font-space-grotesk">
                      API Keys Ready
                    </div>
                  </div>
                )}
              </div>
              
              {/* Mobile tab navigation */}
              <div className="p-4 border-b border-white/10">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setActiveTab('activity')}
                    className={`px-3 py-2 rounded-lg text-xs font-medium font-space-grotesk transition-all duration-200 active:scale-95 ${
                      activeTab === 'activity' 
                        ? 'bg-gradient-to-r from-[#00ff41]/25 to-[#00cc33]/15 text-green-300 border border-green-500/40' 
                        : 'text-white/70 hover:text-white hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    Activity
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('sources')}
                    className={`px-3 py-2 rounded-lg text-xs font-medium font-space-grotesk transition-all duration-200 active:scale-95 ${
                      activeTab === 'sources' 
                        ? 'bg-gradient-to-r from-[#00ff41]/25 to-[#00cc33]/15 text-green-300 border border-green-500/40' 
                        : 'text-white/70 hover:text-white hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    Sources
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`px-3 py-2 rounded-lg text-xs font-medium font-space-grotesk transition-all duration-200 active:scale-95 ${
                      activeTab === 'settings' 
                        ? 'bg-gradient-to-r from-[#00ff41]/25 to-[#00cc33]/15 text-green-300 border border-green-500/40' 
                        : 'text-white/70 hover:text-white hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    Settings
                  </button>
                </div>
              </div>
              
              {/* Mobile sidebar content */}
              <div className="flex-1 overflow-y-auto p-4">
                {activeTab === 'activity' && (
                  <div className="space-y-3">
                    {activityTabs.map((tab, index) => {
                      const getTabTextColor = (type: string, status?: string) => {
                        if (status === 'failed') return 'text-red-300';
                        switch (type) {
                          case 'error': return 'text-red-300';
                          case 'complete': return 'text-green-300';
                          case 'processing': return status === 'active' ? 'text-green-300' : 'text-white';
                          default: return 'text-white';
                        }
                      };

                      const isActive = tab.status === 'active' && tab.type === 'processing';

                      return (
                        <div key={tab.id} className={`p-3 bg-white/5 rounded-lg border border-white/10 ${isActive ? 'animate-pulse' : ''}`}>
                          <div className={`text-sm font-medium font-space-grotesk ${getTabTextColor(tab.type, tab.status)} flex items-center gap-2`}>
                            {tab.title}
                            {isActive && <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>}
                          </div>
                          <div className="text-xs text-white/60 mt-1 font-light font-space-grotesk">
                            {tab.content}
                          </div>
                          <div className="text-xs text-white/40 mt-2">
                            {formatActivityTime(tab.timestamp)}
                          </div>
                        </div>
                      );
                    })}
                    {activityTabs.length === 0 && (
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="text-white/60 text-sm font-light font-space-grotesk">
                          No research activity yet
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'sources' && (
                  <div className="space-y-3">
                    {(realtimeSources.length > 0 || (researchResult && researchResult.all_sources && researchResult.all_sources.length > 0)) ? (
                      (realtimeSources.length > 0 ? realtimeSources : researchResult!.all_sources).map((source: ResearchSource, index) => (
                        <div key={index} className="p-3 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
                             onClick={() => window.open(source.url, '_blank')}>
                          <div className="text-white text-sm font-medium font-space-grotesk mb-1 hover:text-green-300 transition-colors">
                            {source.title || 'Untitled Source'}
                          </div>
                          <div className="text-white/60 text-xs font-light font-space-grotesk">
                            {source.domain} • Layer {source.layer}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 bg-white/5 rounded-lg border border-white/5">
                        <div className="text-white/60 text-sm font-light font-space-grotesk">
                          {hasSearched && isResearching ? 'Research in progress...' : 'No research performed yet'}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'settings' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-white text-sm font-medium font-space-grotesk mb-2">Exa API Key</label>
                      <div className="flex">
                        <input
                          type={showExaKey ? "text" : "password"}
                          value={exaApiKey}
                          onChange={(e) => handleExaKeyChange(e.target.value)}
                          placeholder="Enter your Exa API key..."
                          className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-l-lg text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-green-400"
                        />
                        <button
                          onClick={() => setShowExaKey(!showExaKey)}
                          className="px-3 py-2 bg-white/10 border border-l-0 border-white/20 rounded-r-lg text-white/60 hover:text-white"
                        >
                          {showExaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button 
                        className="mt-2 text-xs text-green-400 hover:text-green-300 underline"
                        onClick={() => window.open('https://exa.ai/?utm_source=cerebras-research', '_blank')}
                      >
                        Get API Key →
                      </button>
                    </div>
                    
                    <div>
                      <label className="block text-white text-sm font-medium font-space-grotesk mb-2">Cerebras API Key</label>
                      <div className="flex">
                        <input
                          type={showCerebrasKey ? "text" : "password"}
                          value={cerebrasApiKey}
                          onChange={(e) => handleCerebrasKeyChange(e.target.value)}
                          placeholder="Enter your Cerebras API key..."
                          className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-l-lg text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-green-400"
                        />
                        <button
                          onClick={() => setShowCerebrasKey(!showCerebrasKey)}
                          className="px-3 py-2 bg-white/10 border border-l-0 border-white/20 rounded-r-lg text-white/60 hover:text-white"
                        >
                          {showCerebrasKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        className="mt-2 text-xs text-green-400 hover:text-green-300 underline"
                        onClick={() => window.open('https://cloud.cerebras.ai?utm_source=deepresearchdemo', '_blank')}
                      >
                        Get API Key →
                      </button>
                    </div>

                    {/* Model Selection */}
                    <div>
                      <label className="block text-white text-sm font-medium font-space-grotesk mb-2">AI Model</label>
                      <select
                        value={selectedModel}
                        onChange={(e) => handleModelChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-green-400 [&>option]:bg-gray-800 [&>option]:text-white"
                      >
                        {availableModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name} - {model.description} {model.recommended ? '(Recommended)' : ''}
                          </option>
                        ))}
                      </select>
                      <div className="mt-2 text-xs text-white/60 font-space-grotesk">
                        Current: {availableModels.find(m => m.id === selectedModel)?.name} - {availableModels.find(m => m.id === selectedModel)?.description}
                      </div>
                    </div>

                    {/* Research Agents Configuration */}
                    <div className="space-y-4">
                      <div className="text-white text-sm font-medium font-space-grotesk">Research Agents Configuration</div>

                      {/* Agent Count Selector */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="text-white text-sm font-light font-space-grotesk">Number of Agents</div>
                          <div className="text-green-400 text-sm font-medium font-space-grotesk">{agentCount}/10</div>
                        </div>
                        <select
                          value={agentCount}
                          onChange={(e) => handleAgentCountChange(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-green-400 [&>option]:bg-gray-800 [&>option]:text-white"
                        >
                          {[...Array(10)].map((_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {i + 1} Agent{i !== 0 ? 's' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Individual Agent Controls */}
                      <div className="space-y-3">
                        <div className="text-white text-sm font-light font-space-grotesk">Individual Agent Controls</div>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {agentConfigs.map((agent) => (
                            <div key={agent.id} className="p-3 bg-white/5 rounded-lg border border-white/10 hover:border-green-400/30 transition-colors">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-white text-sm font-medium font-space-grotesk">
                                      {agent.name}
                                    </span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded ${agent.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'} font-space-grotesk`}>
                                      {agent.enabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                  </div>
                                  <div className="text-white/60 text-xs font-light font-space-grotesk mb-1">
                                    {agent.specialization}
                                  </div>
                                  <div className="text-white/40 text-xs font-light font-space-grotesk">
                                    {agent.description}
                                  </div>
                                </div>
                                <div className="flex-shrink-0">
                                  <button
                                    onClick={() => handleAgentToggle(agent.id)}
                                    className={`w-10 h-6 rounded-full transition-colors ${
                                      agent.enabled
                                        ? 'bg-green-500 hover:bg-green-400'
                                        : 'bg-gray-600 hover:bg-gray-500'
                                    }`}
                                  >
                                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                      agent.enabled ? 'translate-x-5' : 'translate-x-1'
                                    }`}></div>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Reset Button */}
                      <div className="flex justify-center">
                        <button
                          onClick={resetAgentConfig}
                          className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm font-medium font-space-grotesk hover:bg-white/20 transition-all"
                        >
                          Reset to Default (4 Agents)
                        </button>
                      </div>

                      {/* Info Card */}
                      <div className="px-3 py-2 rounded-lg bg-gradient-to-r from-green-500/10 to-green-600/5 border border-green-400/20">
                        <div className="text-green-300 text-xs font-medium font-space-grotesk mb-1">
                          Agent Configuration
                        </div>
                        <div className="text-white/70 text-xs font-light font-space-grotesk">
                          More agents provide broader research coverage but increase cost and time. Fewer agents focus on core areas for faster results.
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Mobile sidebar footer */}
              <div className="p-4 border-t border-white/10">
                <div className="text-center text-white/50 text-xs font-space-grotesk">
                  Swipe right to close
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout */}
      <div className="h-full flex flex-col pt-16 md:pt-20">
        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
                     {/* Main Content */}
           <div className="flex-1 flex flex-col md:mr-80 lg:mr-96 px-4 sm:px-6">
             {/* Hero Section or Research Status */}
             {!hasSearched ? (
               <div className="flex-1 flex flex-col justify-center items-center gap-8 sm:gap-12 py-8 sm:py-12">
                 <div className="text-center space-y-4 sm:space-y-6">
                   <div className="bg-gradient-to-b from-[#00ff41] to-[#00cc33] bg-clip-text text-transparent text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold font-space-grotesk leading-tight">
                     Abhi's Deep Research
                   </div>
                   <div className="text-white/70 text-base sm:text-lg md:text-xl font-light font-space-grotesk leading-normal max-w-2xl">
                     AI-powered research that goes deeper than search
                   </div>
                 </div>

                 <div className="w-full max-w-4xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                   {questions.map((question, index) => (
                     <div key={index} 
                          className="p-4 sm:p-6 bg-white/5 backdrop-blur-[5.10px] rounded-lg border border-white/10 flex justify-between items-start gap-3 sm:gap-4 hover:bg-white/10 transition-all cursor-pointer group"
                          onClick={() => handleSuggestedSearch(question)}>
                       <div className="flex-1 text-white/95 text-sm sm:text-base font-light font-space-grotesk leading-tight group-hover:text-white transition-colors">
                         {question}
                       </div>
                       <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/10 rounded-full flex justify-center items-center group-hover:bg-gradient-to-b group-hover:from-[#00ff41] group-hover:to-[#00cc33] transition-all flex-shrink-0">
                         <ArrowUpRight className="w-3 h-3 sm:w-4 sm:h-4 text-white/80 group-hover:text-white transition-colors" />
                       </div>
                     </div>
                   ))}
                 </div>
               </div>
             ) : isResearching ? (
               <div className="flex-1 flex flex-col justify-center items-center py-8">
                 <div className="w-full max-w-4xl space-y-6">
                   {/* Progress Bar */}
                   <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                     <div 
                       className="h-full bg-gradient-to-r from-green-400 via-green-500 to-green-600 transition-all duration-300 ease-out"
                       style={{ width: `${progress}%` }}
                     />
                   </div>
                   
                   {/* Progress Info */}
                   <div className="text-center space-y-3">
                     <div className="text-green-400 text-2xl sm:text-3xl font-bold font-space-grotesk">
                       {progress}%
                     </div>
                     <div className="text-white/80 text-sm sm:text-base font-light font-space-grotesk max-w-2xl mx-auto">
                       {currentQuery 
                         ? `Current query: "${currentQuery.length > 80 ? currentQuery.substring(0, 80) + '...' : currentQuery}"`
                         : `Searching web for: "${currentSearch.length > 80 ? currentSearch.substring(0, 80) + '...' : currentSearch}"`
                       }
                     </div>
                     <div className="text-white/60 text-xs sm:text-sm font-light font-space-grotesk">
                       {currentStage || `Updated ${formatActivityTime(searchStartTime)} • Time until timeout: ${formatTime(timeLeft)}`}
                     </div>
                   </div>
                 </div>
               </div>
             ) : (
               <div className="flex-1 flex flex-col py-6 overflow-y-auto">
                 {/* Chat-like results area */}
                 <div className="flex-1 space-y-4 sm:space-y-6 max-w-4xl mx-auto w-full">
                   {/* User query bubble */}
                   <div className="flex justify-end">
                     <div className="bg-gradient-to-b from-[#00ff41] to-[#00cc33] text-white px-4 sm:px-6 py-3 sm:py-4 rounded-2xl max-w-[85%] sm:max-w-[80%] shadow-lg">
                       <div className="text-sm sm:text-base font-medium font-space-grotesk">
                         {currentSearch}
                       </div>
                     </div>
                   </div>

                   {/* AI response bubble */}
                   {researchResult && researchResult.final_synthesis && (
                     <div className="flex justify-start">
                       <div className="bg-white/10 backdrop-blur-md text-white px-4 sm:px-6 py-3 sm:py-4 rounded-2xl max-w-[95%] sm:max-w-[90%] border border-white/20 shadow-lg">
                         <div className="text-sm sm:text-base font-light font-space-grotesk leading-relaxed">
                           {formatMarkdownText(researchResult.final_synthesis)}
                         </div>
                         <div className="mt-3 sm:mt-4 pt-3 border-t border-white/10 text-xs sm:text-sm text-white/60 font-light font-space-grotesk">
                           Based on {researchResult.total_sources} sources • Research time: {researchResult.research_time.toFixed(1)}s
                           {researchResult.source_utilization && (
                             <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                               <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100 text-sm sm:text-base">Source Utilization Analysis</h4>
                               <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-xs sm:text-sm">
                                 <div>
                                   <span className="text-gray-600 dark:text-gray-400">Sources Used:</span>
                                   <div className="font-mono text-sm sm:text-lg">
                                     {researchResult.source_utilization.sourcesUsed}/{researchResult.source_utilization.totalSources}
                                   </div>
                                 </div>
                                 <div>
                                   <span className="text-gray-600 dark:text-gray-400">Utilization:</span>
                                   <div className={`font-mono text-sm sm:text-lg ${
                                     researchResult.source_utilization.utilizationScore > 0.7 ? 'text-green-600 dark:text-green-400' :
                                     researchResult.source_utilization.utilizationScore > 0.5 ? 'text-yellow-600 dark:text-yellow-400' :
                                     'text-red-600 dark:text-red-400'
                                   }`}>
                                     {(researchResult.source_utilization.utilizationScore * 100).toFixed(1)}%
                                   </div>
                                 </div>
                                 <div>
                                   <span className="text-gray-600 dark:text-gray-400">Domains Found:</span>
                                   <div className="font-mono text-xs sm:text-sm">
                                     {researchResult.source_utilization.domainsFound.length}
                                   </div>
                                 </div>
                                 <div>
                                   <span className="text-gray-600 dark:text-gray-400">Citation Check:</span>
                                   <div className={`font-mono text-xs sm:text-sm ${
                                     researchResult.source_utilization.foundCitations ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                                   }`}>
                                     {researchResult.source_utilization.foundCitations ? '❌ Found' : '✅ Clean'}
                                   </div>
                                 </div>
                               </div>
                              
                               {/* Detailed verification button */}
                               <button
                                 onClick={() => {
                                   console.log('📋 DETAILED SOURCE VERIFICATION:');
                                   console.log('Open browser console to see detailed verification report');
                                   console.log('This report shows exactly which sources were used and how');
                                 }}
                                 className="mt-3 px-3 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                               >
                                 📋 View Detailed Verification (Console)
                               </button>
                             </div>
                           )}
                         </div>

                         {/* Copy and Export Action Buttons */}
                         <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                           {/* Copy Button */}
                           <button
                             onClick={handleCopyResult}
                             className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-[#00ff41]/20 to-[#00cc33]/10 hover:from-[#00ff41]/30 hover:to-[#00cc33]/20 text-green-300 hover:text-green-200 border border-green-500/30 hover:border-green-400/50 rounded-lg text-xs font-medium font-space-grotesk transition-all duration-200 hover:scale-105"
                           >
                             {showCopiedFeedback ? (
                               <>
                                 <Check className="w-4 h-4" />
                                 Copied!
                               </>
                             ) : (
                               <>
                                 <Copy className="w-4 h-4" />
                                 Copy Result
                               </>
                             )}
                           </button>

                           {/* Export Dropdown */}
                           <div className="relative group">
                             <button
                               disabled={isExporting}
                               className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-[#00ff41]/20 to-[#00cc33]/10 hover:from-[#00ff41]/30 hover:to-[#00cc33]/20 text-green-300 hover:text-green-200 border border-green-500/30 hover:border-green-400/50 rounded-lg text-xs font-medium font-space-grotesk transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                             >
                               <Download className="w-4 h-4" />
                               {isExporting ? 'Exporting...' : 'Export'}
                               <ChevronDown className="w-3 h-3" />
                             </button>

                             {/* Dropdown Menu */}
                             <div className="absolute bottom-full left-0 mb-2 w-40 bg-black/90 backdrop-blur-md border border-green-500/30 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                               <button
                                 onClick={() => handleExportResult('markdown')}
                                 disabled={isExporting}
                                 className="w-full px-3 py-2 text-left text-xs text-green-300 hover:text-green-200 hover:bg-green-500/10 rounded-t-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                               >
                                 📄 Markdown (.md)
                               </button>
                               <button
                                 onClick={() => handleExportResult('pdf')}
                                 disabled={isExporting}
                                 className="w-full px-3 py-2 text-left text-xs text-green-300 hover:text-green-200 hover:bg-green-500/10 rounded-b-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                               >
                                 📋 PDF (Print)
                               </button>
                             </div>
                           </div>
                         </div>
                       </div>
                     </div>
                   )}

                   {/* Error state */}
                   {researchError && (
                     <div className="flex justify-start">
                       <div className="bg-red-500/10 backdrop-blur-md text-red-300 px-4 sm:px-6 py-3 sm:py-4 rounded-2xl border border-red-500/20 max-w-[95%] sm:max-w-[90%]">
                         <div className="text-sm sm:text-base font-light font-space-grotesk">
                           {researchError}
                         </div>
                       </div>
                     </div>
                   )}
                 </div>
               </div>
             )}
           </div>

           {/* Desktop Sidebar */}
           <div className="hidden md:block fixed right-0 top-16 md:top-20 bottom-0 w-80 lg:w-96 bg-gradient-to-br from-[#00ff41]/20 via-[#00ff41]/10 to-[#00cc33]/15 backdrop-blur-[25px] border-l border-white/30 z-30">
             <div className="flex flex-col h-full p-4 lg:p-6">
               {/* Desktop tab navigation */}
               <div className="flex justify-center items-center mb-6">
                 <div className="flex gap-1 bg-white/5 rounded-lg p-1">
                   <button
                     onClick={() => setActiveTab('activity')}
                     className={`px-3 lg:px-4 py-2 rounded-md text-sm font-medium font-space-grotesk transition-all ${
                       activeTab === 'activity' 
                         ? 'bg-gradient-to-r from-[#00ff41]/20 to-[#00cc33]/10 text-green-300 border border-green-500/30' 
                         : 'text-white/70 hover:text-white hover:bg-white/5'
                     }`}
                   >
                     Activity
                   </button>
                   <button
                     onClick={() => setActiveTab('sources')}
                     className={`px-3 lg:px-4 py-2 rounded-md text-sm font-medium font-space-grotesk transition-all ${
                       activeTab === 'sources' 
                         ? 'bg-gradient-to-r from-[#00ff41]/20 to-[#00cc33]/10 text-green-300 border border-green-500/30' 
                         : 'text-white/70 hover:text-white hover:bg-white/5'
                     }`}
                   >
                     Sources
                   </button>
                   <button
                     onClick={() => setActiveTab('settings')}
                     className={`px-3 lg:px-4 py-2 rounded-md text-sm font-medium font-space-grotesk transition-all ${
                       activeTab === 'settings' 
                         ? 'bg-gradient-to-r from-[#00ff41]/20 to-[#00cc33]/10 text-green-300 border border-green-500/30' 
                         : 'text-white/70 hover:text-white hover:bg-white/5'
                     }`}
                   >
                     Settings
                   </button>
                 </div>
               </div>

               {/* Desktop sidebar content */}
               <div className="flex-1 overflow-y-auto">
                 {activeTab === 'activity' && (
                   <div className="space-y-3">
                     {activityTabs.map((tab, index) => {
                       const getTabColor = (type: string, status?: string) => {
                         if (status === 'failed') return 'outline-[#EF4444]';
                         switch (type) {
                           case 'query': return 'outline-[#3B82F6]';
                           case 'sources': return 'outline-[#10B981]';
                           case 'processing': return status === 'active' ? 'outline-[#F59E0B]' : 'outline-[#64748B]';
                           case 'complete': return 'outline-[#06B6D4]';
                           case 'error': return 'outline-[#EF4444]';
                           default: return 'outline-white/20';
                         }
                       };

                       const getTabTextColor = (type: string, status?: string) => {
                         if (status === 'failed') return 'text-red-300';
                         switch (type) {
                           case 'error': return 'text-red-300';
                           case 'complete': return 'text-green-300';
                           case 'processing': return status === 'active' ? 'text-green-300' : 'text-white';
                           default: return 'text-white';
                         }
                       };

                       const getElapsedTime = (timestamp: Date) => {
                         const now = new Date();
                         const elapsed = Math.floor((now.getTime() - timestamp.getTime()) / 1000);
                         if (elapsed < 60) return `${elapsed}s`;
                         const minutes = Math.floor(elapsed / 60);
                         const seconds = elapsed % 60;
                         return `${minutes}m ${seconds}s`;
                       };

                       const isActive = tab.status === 'active' && tab.type === 'processing';

                       return (
                         <div key={tab.id} className={`self-stretch px-3.5 py-3 relative bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-start items-start gap-1 overflow-hidden ${isActive ? 'animate-pulse' : ''}`}>
                           <div className="flex-1 inline-flex flex-col justify-start items-start gap-1">
                             <div className={`self-stretch justify-start text-sm font-medium font-['Space_Grotesk'] leading-tight ${getTabTextColor(tab.type, tab.status)} flex items-center gap-2`}>
                               {tab.title}
                               {isActive && (
                                 <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                               )}
                               {tab.status === 'completed' && tab.type === 'processing' && (
                                 <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                               )}
                             </div>
                             <div className={`self-stretch justify-start text-xs font-light font-['Space_Grotesk'] leading-tight ${tab.type === 'error' ? 'text-red-200' : 'text-white/70'}`}>
                               {tab.content}
                             </div>
                             {tab.details && (
                               <div className="self-stretch flex flex-col gap-1 mt-1">
                                 {tab.details.progress !== undefined && tab.status === 'active' && tab.type === 'processing' && (
                                   <div className="flex items-center gap-2">
                                     <div className="flex-1 bg-white/20 rounded-full h-1">
                                       <div 
                                         className="bg-gradient-to-r from-green-400 to-green-400 h-1 rounded-full transition-all duration-300"
                                         style={{ width: `${tab.details.progress}%` }}
                                       ></div>
                                     </div>
                                     <span className="text-xs text-white/60">{Math.round(tab.details.progress)}%</span>
                                   </div>
                                 )}
                                 {tab.details.sourcesFound !== undefined && tab.details.sourcesFound > 0 && tab.status === 'completed' && (
                                   <div className="text-xs text-white/60">
                                     {tab.details.sourcesFound} sources collected
                                   </div>
                                 )}
                                 {tab.details.currentStep && tab.status === 'active' && (
                                   <div className="text-xs text-green-300 font-medium">
                                     {tab.details.currentStep}
                                   </div>
                                 )}
                               </div>
                             )}
                           </div>
                           <div className="flex flex-col items-end gap-1">
                             <div className="justify-start text-white/70 text-xs font-light font-['Space_Grotesk'] leading-none">
                               {formatActivityTime(tab.timestamp)}
                             </div>
                             {isActive && (
                               <div className="text-xs text-green-300 font-medium">
                                 {getElapsedTime(tab.timestamp)}
                               </div>
                             )}
                           </div>
                           <div className={`w-0 h-full left-[2px] top-0 absolute outline outline-2 outline-offset-[-1px] ${getTabColor(tab.type, tab.status)} blur-[2px]`}></div>
                         </div>
                       );
                     })}

                     {activityTabs.length === 0 && (
                       <div className="self-stretch px-3.5 py-3 relative bg-gradient-to-b from-white/5 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.16)] outline outline-1 outline-offset-[-1px] outline-white/5 inline-flex justify-start items-start gap-3 overflow-hidden">
                         <div className="flex-1 justify-start text-white/60 text-sm font-light font-['Space_Grotesk'] leading-tight">
                           No research activity yet
                         </div>
                       </div>
                     )}
                   </div>
                 )}

                 {activeTab === 'sources' && (
                   <div className="flex flex-col gap-3">
                     {(realtimeSources.length > 0 || (researchResult && researchResult.all_sources && researchResult.all_sources.length > 0)) ? (
                       (realtimeSources.length > 0 ? realtimeSources : researchResult!.all_sources).map((source: ResearchSource, index) => (
                         <div key={index} className="self-stretch px-3 py-2 relative bg-gradient-to-b from-white/10 to-white/0 rounded-lg shadow-[inset_0px_0px_8px_1px_rgba(255,255,255,0.25)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-start items-start gap-2 overflow-hidden hover:from-white/15 transition-all cursor-pointer"
                              onClick={() => window.open(source.url, '_blank')}>
                           <div className="flex-1 inline-flex flex-col justify-start items-start gap-0.5">
                             <div className="self-stretch justify-start text-white text-sm font-medium font-['Space_Grotesk'] leading-tight hover:text-green-300 transition-colors">
                               {source.title || 'Untitled Source'}
                             </div>
                             <div className="self-stretch justify-start text-white/60 text-xs font-light font-['Space_Grotesk'] leading-tight">
                               {source.domain} • Layer {source.layer} • {source.word_count} words
                             </div>
                           </div>
                           <ArrowUpRight className="w-3 h-3 text-white/40 mt-0.5 flex-shrink-0" />
                         </div>
                       ))
                     ) : hasSearched && isResearching ? (
                       <div className="self-stretch px-3.5 py-3 relative bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-start items-start gap-3 overflow-hidden">
                         <div className="flex-1 justify-start text-white text-sm font-light font-['Space_Grotesk'] leading-tight">
                           Research in progress...
                         </div>
                       </div>
                     ) : (
                       <>
                         <div className="self-stretch px-3.5 py-3 relative bg-gradient-to-b from-white/5 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.16)] outline outline-1 outline-offset-[-1px] outline-white/5 inline-flex justify-start items-start gap-3 overflow-hidden">
                           <div className="flex-1 justify-start text-white/60 text-sm font-light font-['Space_Grotesk'] leading-tight">
                             No research performed yet
                           </div>
                         </div>
                         <div className="self-stretch px-3.5 py-3 relative bg-gradient-to-b from-white/5 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.16)] outline outline-1 outline-offset-[-1px] outline-white/5 inline-flex justify-start items-start gap-3 overflow-hidden">
                           <div className="flex-1 justify-start text-white/40 text-sm font-light font-['Space_Grotesk'] leading-tight">
                             Start a search to see clickable research sources
                           </div>
                         </div>
                       </>
                     )}
                   </div>
                 )}

                 {activeTab === 'settings' && (
                   <div className="self-stretch inline-flex flex-col justify-start items-start gap-6">
                     {/* API Keys Section */}
                     <div className="self-stretch flex flex-col justify-start items-start gap-4">
                       <div className="w-full justify-start text-white text-base font-medium font-['Space_Grotesk'] leading-tight">API Keys</div>
                       
                       {/* API Keys Status */}
                       {/* <div className={`self-stretch px-3.5 py-3 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-between items-center overflow-hidden ${
                         apiKeysConfigured 
                           ? 'bg-gradient-to-b from-green-500/20 to-green-600/10' 
                           : 'bg-gradient-to-b from-red-500/20 to-red-600/10'
                       }`}> */}
                         {/* <div className={`justify-start text-sm font-medium font-['Space_Grotesk'] leading-tight ${
                           apiKeysConfigured ? 'text-green-300' : 'text-red-300'
                         }`}>
                           {/* {apiKeysConfigured ? 'API Keys Configured ✓' : 'API Keys Required'} */}
                         {/* </div> */}
                       {/* </div> */}

                       {/* Exa API Key */}
                       <div className="self-stretch flex flex-col justify-start items-start gap-2">
                         <div className="self-stretch inline-flex justify-between items-center">
                           <div className="flex-1 justify-start text-white text-sm font-light font-['Space_Grotesk'] leading-tight">Exa API Key</div>
                           <button 
                             className="px-3 py-1.5 bg-gradient-to-r from-[#00ff41] to-[#00cc33] hover:from-[#39ff14] hover:to-[#00ff41] rounded-lg outline outline-1 outline-green-400/50 hover:outline-green-300 text-white text-xs font-medium font-['Space_Grotesk'] transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25"
                             onClick={() => window.open('https://exa.ai/?utm_source=cerebras-research', '_blank')}
                           >
                             Get API Key →
                           </button>
                         </div>
                         <div className="self-stretch px-3.5 py-3 bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-between items-center overflow-hidden">
                           <input
                             type={showExaKey ? "text" : "password"}
                             value={exaApiKey}
                             onChange={(e) => handleExaKeyChange(e.target.value)}
                             placeholder="Enter your Exa API key..."
                             className="flex-1 bg-transparent border-none outline-none text-white text-sm font-medium font-['Space_Grotesk'] leading-tight placeholder:text-white/40"
                           />
                           <button
                             onClick={() => setShowExaKey(!showExaKey)}
                             className="ml-2 p-1 text-white/60 hover:text-white transition-colors"
                           >
                             {showExaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                           </button>
                         </div>
                       </div>

                       {/* Cerebras API Key */}
                       <div className="self-stretch flex flex-col justify-start items-start gap-2">
                         <div className="self-stretch inline-flex justify-between items-center">
                           <div className="flex-1 justify-start text-white text-sm font-light font-['Space_Grotesk'] leading-tight">Cerebras API Key</div>
                           <button 
                             className="px-3 py-1.5 bg-gradient-to-r from-[#00ff41] to-[#00cc33] hover:from-[#39ff14] hover:to-[#00ff41] rounded-lg outline outline-1 outline-green-400/50 hover:outline-green-300 text-white text-xs font-medium font-['Space_Grotesk'] transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25"
                             onClick={() => window.open('https://cloud.cerebras.ai?utm_source=deepresearchdemo', '_blank')}
                           >
                             Get API Key →
                           </button>
                         </div>
                         <div className="self-stretch px-3.5 py-3 bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 inline-flex justify-between items-center overflow-hidden">
                           <input
                             type={showCerebrasKey ? "text" : "password"}
                             value={cerebrasApiKey}
                             onChange={(e) => handleCerebrasKeyChange(e.target.value)}
                             placeholder="Enter your Cerebras API key..."
                             className="flex-1 bg-transparent border-none outline-none text-white text-sm font-medium font-['Space_Grotesk'] leading-tight placeholder:text-white/40"
                           />
                           <button
                             onClick={() => setShowCerebrasKey(!showCerebrasKey)}
                             className="ml-2 p-1 text-white/60 hover:text-white transition-colors"
                           >
                             {showCerebrasKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                           </button>
                         </div>
                       </div>
                     </div>

                     {/* Model Selection */}
                     <div className="self-stretch flex flex-col justify-start items-start gap-4">
                       <div className="w-full justify-start text-white text-base font-medium font-['Space_Grotesk'] leading-tight">AI Model Selection</div>

                       <div className="self-stretch flex flex-col justify-start items-start gap-2">
                         <div className="self-stretch inline-flex justify-between items-center">
                           <div className="flex-1 justify-start text-white text-sm font-light font-['Space_Grotesk'] leading-tight">Cerebras Model</div>
                         </div>
                         <div className="self-stretch px-3.5 py-3 bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10">
                           <select
                             value={selectedModel}
                             onChange={(e) => handleModelChange(e.target.value)}
                             className="w-full bg-transparent border-none outline-none text-white text-sm font-medium font-['Space_Grotesk'] leading-tight [&>option]:bg-gray-800 [&>option]:text-white"
                           >
                             {availableModels.map((model) => (
                               <option key={model.id} value={model.id}>
                                 {model.name} - {model.description} {model.recommended ? '(Recommended)' : ''}
                               </option>
                             ))}
                           </select>
                         </div>

                         {/* Model info */}
                         <div className="self-stretch px-3 py-2 rounded-lg bg-gradient-to-r from-blue-500/10 to-blue-600/5 border border-blue-400/20">
                           <div className="text-blue-300 text-xs font-medium font-['Space_Grotesk'] mb-1">
                             {availableModels.find(m => m.id === selectedModel)?.name}
                           </div>
                           <div className="text-white/70 text-xs font-light font-['Space_Grotesk']">
                             {availableModels.find(m => m.id === selectedModel)?.description}
                           </div>
                         </div>
                       </div>
                     </div>

                     {/* Research Agents Configuration */}
                     <div className="self-stretch flex flex-col justify-start items-start gap-4">
                       <div className="w-full justify-start text-white text-base font-medium font-['Space_Grotesk'] leading-tight">Research Agents Configuration</div>

                       {/* Agent Count Selector */}
                       <div className="self-stretch flex flex-col justify-start items-start gap-2">
                         <div className="self-stretch inline-flex justify-between items-center">
                           <div className="flex-1 justify-start text-white text-sm font-light font-['Space_Grotesk'] leading-tight">Number of Agents</div>
                           <div className="text-green-400 text-sm font-medium font-['Space_Grotesk']">{agentCount}/10</div>
                         </div>
                         <div className="self-stretch px-3.5 py-3 bg-gradient-to-b from-white/10 to-white/0 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10">
                           <select
                             value={agentCount}
                             onChange={(e) => handleAgentCountChange(Number(e.target.value))}
                             className="w-full bg-transparent border-none outline-none text-white text-sm font-medium font-['Space_Grotesk'] leading-tight [&>option]:bg-gray-800 [&>option]:text-white"
                           >
                             {[...Array(10)].map((_, i) => (
                               <option key={i + 1} value={i + 1}>
                                 {i + 1} Agent{i !== 0 ? 's' : ''}
                               </option>
                             ))}
                           </select>
                         </div>
                       </div>

                       {/* Individual Agent Controls */}
                       <div className="self-stretch flex flex-col justify-start items-start gap-3">
                         <div className="text-white text-sm font-light font-['Space_Grotesk'] leading-tight">Individual Agent Controls</div>
                         <div className="self-stretch flex flex-col gap-2 max-h-60 overflow-y-auto">
                           {agentConfigs.map((agent) => (
                             <div key={agent.id} className="self-stretch px-3 py-2.5 bg-gradient-to-b from-white/5 to-white/0 rounded-lg border border-white/10 hover:border-green-400/30 transition-colors">
                               <div className="flex items-start justify-between gap-3">
                                 <div className="flex-1 min-w-0">
                                   <div className="flex items-center gap-2 mb-1">
                                     <span className="text-white text-sm font-medium font-['Space_Grotesk']">
                                       {agent.name}
                                     </span>
                                     <span className={`text-xs px-1.5 py-0.5 rounded ${agent.enabled ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'} font-['Space_Grotesk']`}>
                                       {agent.enabled ? 'Enabled' : 'Disabled'}
                                     </span>
                                   </div>
                                   <div className="text-white/60 text-xs font-light font-['Space_Grotesk'] leading-tight mb-1">
                                     {agent.specialization}
                                   </div>
                                   <div className="text-white/40 text-xs font-light font-['Space_Grotesk'] leading-tight">
                                     {agent.description}
                                   </div>
                                 </div>
                                 <div className="flex-shrink-0">
                                   <button
                                     onClick={() => handleAgentToggle(agent.id)}
                                     className={`w-10 h-6 rounded-full transition-colors ${
                                       agent.enabled
                                         ? 'bg-green-500 hover:bg-green-400'
                                         : 'bg-gray-600 hover:bg-gray-500'
                                     }`}
                                   >
                                     <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                       agent.enabled ? 'translate-x-5' : 'translate-x-1'
                                     }`}></div>
                                   </button>
                                 </div>
                               </div>
                             </div>
                           ))}
                         </div>
                       </div>

                       {/* Reset Button */}
                       <div className="self-stretch flex justify-center">
                         <button
                           onClick={resetAgentConfig}
                           className="px-4 py-2 bg-gradient-to-b from-gray-600/50 to-gray-700/50 rounded-lg border border-gray-500/30 text-white text-sm font-medium font-['Space_Grotesk'] hover:from-gray-500/50 hover:to-gray-600/50 transition-all"
                         >
                           Reset to Default (4 Agents)
                         </button>
                       </div>

                       {/* Info Card */}
                       <div className="self-stretch px-3 py-2 rounded-lg bg-gradient-to-r from-green-500/10 to-green-600/5 border border-green-400/20">
                         <div className="text-green-300 text-xs font-medium font-['Space_Grotesk'] mb-1">
                           Agent Configuration
                         </div>
                         <div className="text-white/70 text-xs font-light font-['Space_Grotesk'] leading-normal">
                           More agents provide broader research coverage but increase cost and time. Fewer agents focus on core areas for faster results.
                         </div>
                       </div>
                     </div>

                     {/* Model Usage Info */}
                     {/* <div className="self-stretch flex flex-col justify-start items-start gap-4"> */}
                       {/* <div className="w-full justify-start text-white text-base font-medium font-['Space_Grotesk'] leading-tight">Model Configuration</div> */}
                       
                       {/* <div className="self-stretch px-3.5 py-3 rounded-xl shadow-[inset_0px_0px_10px_2px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/10 bg-gradient-to-b from-blue-500/20 to-blue-600/10"> */}
                         {/* <div className="text-blue-300 text-sm font-medium font-['Space_Grotesk'] leading-tight mb-2">
                           Intelligent Model Selection ✨
                         </div>
                         <div className="text-white/80 text-sm font-light font-['Space_Grotesk'] leading-normal">
                           The system automatically uses all available Cerebras models with intelligent cycling, rate limiting, and failover for optimal performance.
                         </div> */}
                       {/* </div> */}
                     {/* </div> */}
                   </div>
                 )}
               </div>
             </div>
           </div>
         </div>

         {/* Search Bar */}
         <div className="px-4 sm:px-6 py-4 border-t border-white/10 md:mr-80 lg:mr-96">
           <div className="flex items-center gap-3 max-w-4xl mx-auto">
             <input
               type="text"
               className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white text-sm sm:text-base placeholder:text-white/40 focus:outline-none focus:border-green-400 transition-colors"
               placeholder="What would you like to research?"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               onKeyPress={handleKeyPress}
             />
             <button 
               className={`px-4 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${
                 isResearching 
                   ? 'bg-gray-600 cursor-not-allowed text-white' 
                   : 'bg-gradient-to-r from-[#00ff41] to-[#00cc33] hover:from-[#39ff14] hover:to-[#00ff41] text-white'
               }`}
               onClick={handleSearch}
               disabled={isResearching}
             >
               {isResearching ? (
                 <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
               ) : (
                 <ArrowRight className="w-5 h-5" />
               )}
               <span className="hidden sm:inline">
                 {isResearching ? 'Researching...' : ''}
               </span>
             </button>
           </div>
         </div>
               </div>

      {/* Secret Code Popup */}
      {showSecretPrompt && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-white/15 to-white/5 rounded-2xl shadow-[inset_0px_0px_20px_4px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/20 backdrop-blur-[20px] p-6 sm:p-8 max-w-lg mx-auto">
            <div className="text-center">
              <div className="text-white text-2xl font-bold font-space-grotesk leading-tight mb-4">
                🔐 Admin Access
              </div>
              <div className="text-white/80 text-sm font-light font-space-grotesk leading-normal mb-6">
                Enter the admin secret code to use pre-configured API keys, or continue as a public user to enter your own keys.
              </div>

              <div className="mb-6">
                <input
                  type="password"
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value)}
                  onKeyPress={handleSecretKeyPress}
                  placeholder="Enter secret code..."
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-green-400 transition-colors"
                />
                {secretError && (
                  <div className="mt-2 text-red-400 text-xs font-space-grotesk">
                    {secretError}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  className="px-6 py-3 bg-gradient-to-b from-gray-600 to-gray-700 rounded-lg shadow-[inset_0px_0px_2px_1px_rgba(255,255,255,0.25)] text-white text-sm font-medium font-space-grotesk leading-tight hover:from-gray-500 hover:to-gray-600 transition-all"
                  onClick={handleContinueWithoutCode}
                >
                  Continue without code
                </button>
                <button
                  className="px-6 py-3 bg-gradient-to-b from-[#00ff41] to-[#00cc33] rounded-lg shadow-[inset_0px_0px_2px_1px_rgba(255,255,255,0.25)] text-white text-sm font-medium font-space-grotesk leading-tight hover:from-[#39ff14] hover:to-[#00ff41] transition-all"
                  onClick={handleSecretCodeSubmit}
                >
                  Verify Code
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error/Timeout Popup */}
      {(showTimeoutPopup || researchError) && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-white/15 to-white/5 rounded-2xl shadow-[inset_0px_0px_20px_4px_rgba(255,255,255,0.32)] outline outline-1 outline-offset-[-1px] outline-white/20 backdrop-blur-[20px] p-6 sm:p-8 max-w-lg mx-auto">
            <div className="text-center">
              {/* Header with icon based on error type */}
              <div className="mb-4">
                {researchError?.includes('credits exhausted') ? (
                  <div className="text-6xl mb-2">💳</div>
                ) : researchError?.includes('Cerebras API rate limit exceeded') ? (
                  <div className="text-6xl mb-2">⚡</div>
                ) : researchError?.includes('rate limit') ? (
                  <div className="text-6xl mb-2">🚦</div>
                ) : researchError ? (
                  <div className="text-6xl mb-2">❌</div>
                ) : (
                  <div className="text-6xl mb-2">⏰</div>
                )}
                <div className="text-white text-xl font-bold font-space-grotesk leading-tight">
                  {researchError?.includes('credits exhausted') 
                    ? 'API Credits Exhausted'
                    : researchError?.includes('Cerebras API rate limit exceeded')
                    ? 'AI Models Temporarily Busy'
                    : researchError?.includes('rate limit')
                    ? 'Rate Limit Reached'
                    : researchError ? 'Research Failed' : 'Research Timeout'}
                </div>
              </div>
              
              <div className="text-white/80 text-sm font-light font-space-grotesk leading-normal mb-6">
                {researchError?.includes('credits exhausted') 
                  ? 'Your API credits have been used up. Please check your API provider dashboards and add more credits to continue.'
                  : researchError?.includes('Cerebras API rate limit exceeded')
                  ? 'The AI models are currently experiencing high demand. Please wait a moment and try again.'
                  : researchError?.includes('rate limit')
                  ? 'You\'ve hit the rate limit for API calls. Please wait a moment before trying again.'
                  : researchError
                  ? `Research encountered an error: ${researchError}`
                  : 'The research took longer than expected and was cancelled. You can try again with a more specific query.'}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button 
                  className="px-4 sm:px-6 py-3 bg-gradient-to-b from-gray-600 to-gray-700 rounded-lg shadow-[inset_0px_0px_2px_1px_rgba(255,255,255,0.25)] text-white text-sm font-medium font-space-grotesk leading-tight hover:from-gray-500 hover:to-gray-600 transition-all"
                  onClick={() => {
                    setShowTimeoutPopup(false);
                    setResearchError(null);
                  }}
                >
                  Close
                </button>
                {!researchError?.includes('credits exhausted') && (
                  <button 
                    className="px-4 sm:px-6 py-3 bg-gradient-to-b from-[#00ff41] to-[#00cc33] rounded-lg shadow-[inset_0px_0px_2px_1px_rgba(255,255,255,0.25)] text-white text-sm font-medium font-space-grotesk leading-tight hover:from-[#39ff14] hover:to-[#00ff41] transition-all"
                    onClick={() => {
                      setShowTimeoutPopup(false);
                      setResearchError(null);
                      if (currentSearch) {
                        handleSuggestedSearch(currentSearch);
                      }
                    }}
                  >
                    Try Again
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;