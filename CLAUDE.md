# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Build and Development
```bash
yarn dev          # Start development server on port 3000
yarn build        # Build for production
yarn preview      # Preview production build
```

### Package Management
This project uses Yarn v4.7.0 with yarn.lock. Always use `yarn` instead of `npm`.

## Architecture Overview

### Multi-Agent AI Research System
This is a comprehensive AI research platform that uses multiple specialized agents to conduct in-depth research on any topic. The system integrates directly with external APIs (Exa for search, Cerebras for AI inference) to provide real-time, comprehensive research reports.

### Key Components

**Frontend (React/TypeScript)**
- `src/App.tsx` - Main application component with search interface, real-time progress tracking, and results display
- `src/api.ts` - Core research orchestration system with multi-agent architecture
- `src/index.tsx` - Application entry point
- Real-time streaming updates and mobile-responsive design with Tailwind CSS

**API Integration Architecture**
- **ExaAPIService**: Web search and content extraction with rate limiting and error handling
- **CerebrasAPIService**: Multi-model AI inference with intelligent switching between 4+ models (llama-3.3-70b, llama-3.1-8b, etc.)
- **SpecialistAgent**: Individual research agents with distinct specializations
- **LeadResearcher**: Orchestrates the multi-agent system and synthesizes final reports

### Multi-Agent Research Flow
1. **Parallel Agent Execution**: 4 specialized agents work simultaneously:
   - Core concepts and fundamentals
   - Latest developments and breakthroughs
   - Key players, companies, and market dynamics
   - Future implications and emerging trends

2. **Intelligent Model Switching**: Automatic failover between Cerebras models when rate limits are hit, with real-time health monitoring

3. **Real-time Progress Tracking**: Live updates of source collection, agent status, and synthesis progress

4. **Comprehensive Synthesis**: Multi-stage analysis using structured report generation with specialized section writers

### Configuration

**API Keys**: The application supports multiple configuration methods with admin access control:

1. **Admin Access** (Environment Variables):
   - `VITE_ADMIN_SECRET` - Secret code for admin access (optional)
   - `VITE_EXA_API_KEY` - Exa API key for web search and content extraction
   - `VITE_CEREBRAS_API_KEY` - Cerebras API key for AI analysis and synthesis
   - When admin enters correct secret code, automatically loads environment API keys
   - Admin access is remembered in localStorage for subsequent visits

2. **Public Access** (Manual Entry):
   - Users click "Continue without code" on landing page
   - Must manually enter API keys through Settings tab
   - Keys are stored in browser localStorage
   - Ideal for users with their own API accounts

3. **Access Control Flow**:
   - **First Visit**: Secret code prompt appears on landing page
   - **Admin**: Enters secret → Auto-loads env vars → Full access
   - **Public**: Skips/wrong code → Must provide own API keys → Limited to localStorage
   - **Returning Users**: Choice is remembered, appropriate flow is loaded automatically

### Build Configuration

**Vite + React + TypeScript**
- Development server with hot reload on port 3000
- Production builds to `dist/` directory
- Proxy configuration for API endpoints (`/api` routes)
- TypeScript with strict mode enabled

**Tailwind CSS**
- Custom color palette with Space Grotesk font
- Responsive design with mobile-first approach
- Custom gradient configurations for brand colors

### Deployment

**Netlify Integration**
- `public/_redirects` file handles SPA routing
- Automatic builds from main branch
- Environment variables for API keys (optional)

## Important Notes

- **Rate Limiting**: Both Exa and Cerebras APIs have rate limits. The system includes intelligent rate limiting and model switching to maximize throughput.
- **Error Handling**: Comprehensive error handling for API failures, credit exhaustion, and network issues.
- **Source Deduplication**: Global URL tracking prevents duplicate sources across all research agents.
- **Real-time Updates**: WebSocket-style progress updates keep users informed during long research sessions (typically 12-16 minutes).

## Development Considerations

When working on this codebase:
1. Always test API integrations with valid keys in the Settings tab
2. Be aware of the multi-agent parallel execution - debugging requires understanding async flows
3. The synthesis process uses multiple LLM calls and can be expensive - optimize carefully
4. Mobile responsiveness is critical as users often research on mobile devices
5. Error states and loading states are essential due to the long-running nature of research tasks