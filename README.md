# 🔬 Multi-Agent Research System

A comprehensive research platform that uses multiple AI agents to conduct in-depth research on any topic. Built with React/TypeScript frontend and direct API integration.

## ✨ Features

### 🤖 Multi-Agent Architecture
- **4 Specialized Research Agents** working in parallel
- **Core Concepts Agent**: Fundamentals and principles
- **Latest Developments Agent**: Recent breakthroughs and news
- **Market Analysis Agent**: Key players and industry dynamics  
- **Future Trends Agent**: Emerging applications and predictions

### 🔄 Intelligent Model Switching
- **Automatic failover** between Cerebras models when rate limits are hit
- **Smart load balancing** across llama-3.3-70b, llama-3.1-70b, and llama-3.1-8b
- **Real-time status tracking** of model availability
- **3-5x faster processing** by avoiding rate limit waits

### 🎯 Advanced Research Capabilities
- **No corner-cutting**: Every source fully analyzed
- **Complete source utilization**: All collected sources used in synthesis
- **Intelligent context windowing**: Process unlimited content within API limits
- **Comprehensive synthesis**: Multi-stage analysis ensuring all data is preserved

### 🔍 Real-Time Research Experience
- **Live source streaming** as agents discover content
- **Progress tracking** with detailed activity logs
- **Model status monitoring** showing rate limit usage
- **Transparent error handling** with automatic retries

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Exa API key ([get one here](https://exa.ai))
- Cerebras API key ([get one here](https://cerebras.ai))

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd multi-agent-research

# Install dependencies using Yarn (required)
yarn install

# Copy environment variables template
cp .env.example .env

# Add your API keys to .env file
# VITE_EXA_API_KEY=your_exa_api_key_here
# VITE_CEREBRAS_API_KEY=your_cerebras_api_key_here

# Start development server
yarn dev
```

### Configuration

**Option 1: Environment Variables with Admin Access (Recommended for Deployment)**
1. Copy `.env.example` to `.env`
2. Set your environment variables:
   - `VITE_ADMIN_SECRET`: Your secret admin code (optional)
   - `VITE_EXA_API_KEY`: For web search and content extraction ([get one here](https://exa.ai))
   - `VITE_CEREBRAS_API_KEY`: For AI analysis and synthesis ([get one here](https://cerebras.ai))
3. **Admin Access**: Enter your secret code on the landing page to use pre-configured API keys
4. **Public Access**: Click "Continue without code" for users to enter their own API keys

**Option 2: Manual Configuration**
1. Open the application in your browser
2. Click "Continue without code" on the landing page
3. Go to the Settings tab in the right sidebar
4. Manually enter your API keys (stored in browser localStorage)

## 🏗️ Architecture

### Frontend (React/TypeScript)
- **Modern React** with TypeScript and Tailwind CSS
- **Real-time updates** via streaming APIs
- **Responsive design** with beautiful UI components
- **State management** for research sessions and progress

### API Integration
- **Direct API calls** to Exa and Cerebras
- **Intelligent rate limiting** and model switching
- **Error handling** with automatic fallbacks
- **Netlify Functions** for production deployments

### Multi-Agent System
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Research      │    │    Specialist    │    │   Intelligent   │
│  Coordinator    │───▶│     Agents       │───▶│ Model Switching │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                        │                        │
        ▼                        ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│ Progress        │    │    Source        │    │   Final         │
│ Tracking        │    │  Collection      │    │  Synthesis      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🛠️ Development

### Available Scripts
```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

### Project Structure
```
src/
├── api.ts         # API services and multi-agent logic
├── App.tsx        # Main application component
├── index.tsx      # Application entry point
└── styles.css     # Global styles

public/            # Static assets
netlify/           # Netlify Functions
dist/              # Production build output
```

## 🔧 Configuration

### Environment Variables
The application uses browser localStorage for API key storage. For production deployments, you can also use:

- `VITE_EXA_API_KEY` - Default Exa API key
- `VITE_CEREBRAS_API_KEY` - Default Cerebras API key

### Model Selection
Choose between available Cerebras models:
- **Llama 3.3 70B** - Most capable, best for complex analysis
- **Llama 3.1 70B** - Balanced performance and speed  
- **Llama 3.1 8B** - Fastest, good for simple tasks

## 📊 Rate Limits & Performance

### API Limits (per model)
- **Requests**: 30/minute, 900/hour, 14,400/day
- **Tokens**: 60,000/minute, 1,000,000/hour, 1,000,000/day
- **Context**: 8,192 tokens per request

### Intelligent Distribution
- Automatic load balancing across 4 models
- Maximum 53% utilization of any single model
- Processing time: 12-16 minutes (down from 38-48 minutes)
- 19-24 API calls per research session

## 🚀 Deployment

### Netlify (Recommended)
1. Connect your GitHub repository to Netlify
2. Set build command: `yarn build`
3. Set publish directory: `dist`
4. **Add environment variables** in Netlify dashboard:
   - `VITE_ADMIN_SECRET`: Your secret admin code (for privileged access)
   - `VITE_EXA_API_KEY`: Your Exa API key
   - `VITE_CEREBRAS_API_KEY`: Your Cerebras API key
5. Deploy automatically triggers on git push

**Usage after deployment:**
- **You (Admin)**: Enter your secret code → Instant access with pre-configured API keys
- **Public Users**: Click "Continue without code" → Must provide their own API keys

### Manual Deployment
```bash
yarn build
# Upload dist/ folder to your hosting provider
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Exa AI** for powerful web search capabilities
- **Cerebras** for fast inference and multiple model options
- **React & TypeScript** ecosystem for excellent developer experience
- **Tailwind CSS** for beautiful, responsive design 