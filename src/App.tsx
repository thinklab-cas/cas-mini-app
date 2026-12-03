import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AppBar, Empty, ScrollTop, TabBar } from './components/ui';
import { useFeatures } from './lib/hooks';
import { useMe } from './lib/useMe';
import Assistant from './pages/Assistant';
import { About, Culture, HamletPage, Hotlines, Legal, Notices, PledgeList, PledgeSign, Ratings } from './pages/Community';
import FeedbackPage, { FeedbackDetail } from './pages/Feedback';
import Home from './pages/Home';
import { NewsDetail, NewsList } from './pages/News';
import Officers from './pages/Officers';
import { ProfileEdit } from './pages/Profile';
import Reception, { BookAppointment } from './pages/Reception';
import { AskQuestion, ServiceDetail, ServiceList } from './pages/Services';

const TABS = ['/', '/news', '/hotlines', '/procedures', '/hamlet'];
/** Màn hình thuộc tính năng đang tắt (Feature Toggle) → thông báo thân thiện; backend cũng chặn API. */
function Gate({ k, children }: { k: string; children: ReactNode }) {
  const { ready, on } = useFeatures();
  if (ready && !on(k)) return <><AppBar title="Tính năng chưa mở" /><div className="page"><Empty title="Tính năng này hiện chưa được mở" hint="Đơn vị sẽ cập nhật khi sẵn sàng." /></div></>;
  return <>{children}</>;
}
function Frame() {
  const { pathname } = useLocation();
  const me = useMe();
  const { on } = useFeatures();
  const tab = TABS.includes(pathname);
  return (
    <div className={`app${tab ? '' : ' no-tab'}`}>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/news" element={<Gate k="news"><NewsList /></Gate>} />
        <Route path="/news/:id" element={<Gate k="news"><NewsDetail /></Gate>} />
        <Route path="/procedures" element={<Gate k="procedures"><ServiceList /></Gate>} />
        <Route path="/procedures/ask" element={<Gate k="procedures.qa"><AskQuestion /></Gate>} />
        <Route path="/procedures/:id" element={<Gate k="procedures"><ServiceDetail /></Gate>} />
        <Route path="/reception" element={<Gate k="reception"><Reception /></Gate>} />
        <Route path="/reception/book" element={<Gate k="reception.appointments"><BookAppointment /></Gate>} />
        <Route path="/notices" element={<Gate k="broadcast"><Notices /></Gate>} />
        <Route path="/ratings" element={<Gate k="ratings"><Ratings /></Gate>} />
        <Route path="/officers" element={<Gate k="officers"><Officers /></Gate>} />
        <Route path="/hotlines" element={<Gate k="hotlines"><Hotlines /></Gate>} />
        <Route path="/pledges" element={<Gate k="pledges"><PledgeList /></Gate>} />
        <Route path="/pledges/:id" element={<Gate k="pledges"><PledgeSign /></Gate>} />
        <Route path="/legal" element={<Gate k="legal"><Legal /></Gate>} />
        <Route path="/culture" element={<Gate k="culture"><Culture /></Gate>} />
        <Route path="/about" element={<Gate k="about"><About /></Gate>} />
        <Route path="/hamlet" element={<Gate k="hamlets"><HamletPage /></Gate>} />
        <Route path="/feedback" element={<Gate k="feedback"><FeedbackPage /></Gate>} />
        <Route path="/me/feedbacks/:id" element={<Gate k="feedback"><FeedbackDetail /></Gate>} />
        <Route path="/assistant" element={<Gate k="faq"><Assistant /></Gate>} />
        <Route path="/me/profile" element={<Gate k="citizen_profile_gate"><ProfileEdit /></Gate>} />
        <Route path="*" element={<Home />} />
      </Routes>
      {tab ? <TabBar badge={(me.data?.unreadNotices ?? 0) + (me.data?.unseenReplies ?? 0)} on={on} /> : null}
    </div>
  );
}
export default function App() { return <HashRouter><Frame /></HashRouter>; }
