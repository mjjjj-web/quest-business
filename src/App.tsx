import React from "react";
import { Routes, Route, useParams } from "react-router-dom";
import BusinessLayout from "./layouts/BusinessLayout";
import SurveyLayout from "./layouts/SurveyLayout";
import BusinessPanel from "./components/Business/BusinessPanel";
import BusinessPollView from "./components/Business/BusinessPollView";
import BusinessSurveyView from "./components/Business/BusinessSurveyView";
import BusinessSurveyPreviewPage from "./components/Business/BusinessSurveyPreview";
import BusinessPollPreview from "./components/Business/BusinessPollPreview";

// Wrapper components for routing
function BusinessPollRoute() {
  const { pollId } = useParams<{ pollId: string }>();
  return <BusinessPollView pollId={pollId || ''} />;
}

function BusinessSurveyRoute() {
  const { surveyId } = useParams<{ surveyId: string }>();
  return <BusinessSurveyView surveyId={surveyId || ''} />;
}

// Główny komponent aplikacji
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<BusinessLayout />}>
        <Route index element={<BusinessPanel onBack={() => {}} />} />
        <Route path="poll/:pollId/preview" element={<BusinessPollPreview />} />
        <Route path="survey/:surveyId/preview" element={<BusinessSurveyPreviewPage />} />
      </Route>
      <Route path="/business" element={<SurveyLayout />}>
        <Route path="poll/:pollId" element={<BusinessPollRoute />} />
        <Route path="survey/:surveyId" element={<BusinessSurveyRoute />} />
      </Route>
    </Routes>
  );
}
