import { lazy } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProfileProvider } from './context/ProfileContext'
import { ProfilePlanSync } from './components/ProfilePlanSync'
import { ThemeProvider } from './context/ThemeContext'
import { Home } from './pages/Home'

const GettingStarted = lazy(() => import('./pages/GettingStarted').then((m) => ({ default: m.GettingStarted })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const AcademicProfilePage = lazy(() =>
  import('./pages/AcademicProfile').then((m) => ({ default: m.AcademicProfilePage })),
)
const PathwayBuilder = lazy(() => import('./pages/PathwayBuilder').then((m) => ({ default: m.PathwayBuilder })))
const DegreeAuditPage = lazy(() => import('./pages/DegreeAudit').then((m) => ({ default: m.DegreeAuditPage })))
const PrerequisiteExplorer = lazy(() =>
  import('./pages/PrerequisiteExplorer').then((m) => ({ default: m.PrerequisiteExplorer })),
)
const UniversityExplorer = lazy(() =>
  import('./pages/UniversityExplorer').then((m) => ({ default: m.UniversityExplorer })),
)
const EquivalencyExplorer = lazy(() =>
  import('./pages/EquivalencyExplorer').then((m) => ({ default: m.EquivalencyExplorer })),
)
const TransferTracker = lazy(() => import('./pages/TransferTracker').then((m) => ({ default: m.TransferTracker })))
const EconomicSimulator = lazy(() => import('./pages/EconomicSimulator').then((m) => ({ default: m.EconomicSimulator })))
const AdvisorReports = lazy(() => import('./pages/AdvisorReports').then((m) => ({ default: m.AdvisorReports })))
const DataSources = lazy(() => import('./pages/DataSources').then((m) => ({ default: m.DataSources })))
const Privacy = lazy(() => import('./pages/Privacy').then((m) => ({ default: m.Privacy })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const ResearchLab = lazy(() => import('./pages/ResearchLab').then((m) => ({ default: m.ResearchLab })))
const ScenarioLab = lazy(() => import('./pages/ScenarioLab').then((m) => ({ default: m.ScenarioLab })))
const SemesterPlanner = lazy(() => import('./pages/SemesterPlanner').then((m) => ({ default: m.SemesterPlanner })))
const Feedback = lazy(() => import('./pages/Feedback').then((m) => ({ default: m.Feedback })))
const Publications = lazy(() => import('./pages/Publications').then((m) => ({ default: m.Publications })))
const Methodology = lazy(() => import('./pages/Methodology').then((m) => ({ default: m.Methodology })))
const Documentation = lazy(() => import('./pages/Documentation').then((m) => ({ default: m.Documentation })))
const Onboarding = lazy(() => import('./pages/Onboarding').then((m) => ({ default: m.Onboarding })))
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })))

export default function App() {
  return (
    <ThemeProvider>
      <ProfileProvider>
        <ProfilePlanSync />
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="home" element={<Home />} />
              <Route path="getting-started" element={<GettingStarted />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="profile" element={<AcademicProfilePage />} />
              <Route path="onboarding" element={<Onboarding />} />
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
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </HashRouter>
      </ProfileProvider>
    </ThemeProvider>
  )
}