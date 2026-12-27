import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProfileProvider } from './context/ProfileContext'
import { ThemeProvider } from './context/ThemeContext'
import { Home } from './pages/Home'
import { GettingStarted } from './pages/GettingStarted'
import { Dashboard } from './pages/Dashboard'
import { AcademicProfilePage } from './pages/AcademicProfile'
import { PathwayBuilder } from './pages/PathwayBuilder'
import { DegreeAuditPage } from './pages/DegreeAudit'
import { PrerequisiteExplorer } from './pages/PrerequisiteExplorer'
import { UniversityExplorer } from './pages/UniversityExplorer'
import { EquivalencyExplorer } from './pages/EquivalencyExplorer'
import { TransferTracker } from './pages/TransferTracker'
import { EconomicSimulator } from './pages/EconomicSimulator'
import { AdvisorReports } from './pages/AdvisorReports'
import { DataSources } from './pages/DataSources'
import { Privacy } from './pages/Privacy'
import { About } from './pages/About'
import { ResearchLab } from './pages/ResearchLab'
import { ScenarioLab } from './pages/ScenarioLab'
import { SemesterPlanner } from './pages/SemesterPlanner'
import { Feedback } from './pages/Feedback'
import { Publications } from './pages/Publications'
import { Methodology } from './pages/Methodology'
import { Documentation } from './pages/Documentation'

export default function App() {
  return (
    <ThemeProvider>
      <ProfileProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="getting-started" element={<GettingStarted />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="profile" element={<AcademicProfilePage />} />
              <Route path="pathways" element={<PathwayBuilder />} />
              <Route path="semester-planner" element={<SemesterPlanner />} />
              <Route path="degree-audit" element={<DegreeAuditPage />} />
              <Route path="prerequisites" element={<PrerequisiteExplorer />} />
              <Route path="universities" element={<UniversityExplorer />} />
              <Route path="equivalencies" element={<EquivalencyExplorer />} />
              <Route path="transfer-tracker" element={<TransferTracker />} />
              <Route path="economics" element={<EconomicSimulator />} />
              <Route path="advisor-reports" element={<AdvisorReports />} />
              <Route path="data-sources" element={<DataSources />} />
              <Route path="feedback" element={<Feedback />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="about" element={<About />} />
              <Route path="research-lab" element={<ResearchLab />} />
              <Route path="publications" element={<Publications />} />
              <Route path="methodology" element={<Methodology />} />
              <Route path="documentation" element={<Documentation />} />
              <Route path="scenario-lab" element={<ScenarioLab />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ProfileProvider>
    </ThemeProvider>
  )
}