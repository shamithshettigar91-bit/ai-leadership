import { TriangleAlert } from 'lucide-react';
import { Layout } from './components/Layout';
import { LaunchProvider } from './components/Launch';
import { BANK_VALIDATION } from './lib/questionBank';
import { useRoute } from './router';
import { AnalyticsPage } from './pages/Analytics';
import { CategoryPage } from './pages/CategoryPractice';
import { Dashboard } from './pages/Dashboard';
import { MixedPage } from './pages/MixedQuiz';
import { MockPage } from './pages/MockTest';
import { ModulesPage } from './pages/ModulePractice';
import { NotebookPage } from './pages/Notebook';
import { QuizPage } from './pages/Quiz';
import { ResultPage } from './pages/Result';
import { ReviewPage } from './pages/Review';
import { SettingsPage } from './pages/Settings';

export default function App() {
  const [page = '', arg] = useRoute();

  if (page === 'quiz') return <LaunchProvider><QuizPage /></LaunchProvider>;

  const body = (() => {
    switch (page) {
      case 'modules': return <ModulesPage />;
      case 'co': return <CategoryPage kind="co" />;
      case 'bloom': return <CategoryPage kind="bloom" />;
      case 'mixed': return <MixedPage />;
      case 'mock': return <MockPage />;
      case 'notebook': return <NotebookPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'settings': return <SettingsPage />;
      case 'result': return <ResultPage id={arg} />;
      case 'review': return <ReviewPage id={arg} />;
      default: return <Dashboard />;
    }
  })();

  return (
    <LaunchProvider>
      <Layout route={page}>
        {!BANK_VALIDATION.ok && (
          <div className="mb-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <TriangleAlert className="shrink-0" size={18} />
            <span>Question bank validation failed: {BANK_VALIDATION.errors.length} issue(s). Questions with errors have been withheld from practice. See Settings &amp; Data.</span>
          </div>
        )}
        {body}
      </Layout>
    </LaunchProvider>
  );
}
