import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ScrollTop, TabBar } from './components/ui';
import { useMe } from './lib/useMe';
import Assistant from './pages/Assistant';
import FeedbackPage from './pages/Feedback';
import Home from './pages/Home';
import { NewsDetail, NewsList } from './pages/News';
import Officers from './pages/Officers';
import Portal from './pages/Portal';
import { FeedbackDetail, Me, MyFeedbacks, Pledge, ProfileEdit } from './pages/Profile';
import Reception from './pages/Reception';
import { ServiceDetail, ServiceList } from './pages/Services';

const TABS = ['/', '/news', '/pledge', '/me'];
function Frame() {
  const { pathname } = useLocation();
  const me = useMe();
  const tab = TABS.includes(pathname);
  return (
    <div className={`app${tab ? '' : ' no-tab'}`}>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/news" element={<NewsList />} />
        <Route path="/news/:id" element={<NewsDetail />} />
        <Route path="/pledge" element={<Pledge />} />
        <Route path="/me" element={<Me />} />
        <Route path="/me/profile" element={<ProfileEdit />} />
        <Route path="/me/feedbacks" element={<MyFeedbacks />} />
        <Route path="/me/feedbacks/:id" element={<FeedbackDetail />} />
        <Route path="/officers" element={<Officers />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/services" element={<ServiceList />} />
        <Route path="/services/:id" element={<ServiceDetail />} />
        <Route path="/portal" element={<Portal />} />
        <Route path="/reception" element={<Reception />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {tab ? <TabBar badge={me.data?.unseenReplies ?? 0} /> : null}
    </div>
  );
}
export default function App() { return <HashRouter><Frame /></HashRouter>; }
