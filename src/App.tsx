import React, { useState, useEffect } from "react";
import { ToastProvider } from "./components/common/Toast";
import { AdminLayout, AdminTab } from "./components/admin/AdminLayout";
import { AdminAnalyticsView } from "./components/admin/AdminAnalyticsView";
import { AdminStoryListView } from "./components/admin/AdminStoryListView";
import { AdminStoryDetailView } from "./components/admin/AdminStoryDetailView";
import { AdminPDFUploadStudio } from "./components/admin/AdminPDFUploadStudio";
import { AdminLoginPage } from "./components/auth/AdminLoginPage";
import { authApi } from "./api";

const getUserWebBaseUrl = () => {
  if (typeof window !== "undefined") {
    const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocalhost) {
      return "http://localhost:5173";
    }
  }
  return "https://web-doc-truyen-theta.vercel.app";
};

export const AdminAppContent: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(authApi.isAuthenticated());
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [selectedStoryId, setSelectedStoryId] = useState<string>("");
  const [detailInitialTab, setDetailInitialTab] = useState<"chapters" | "pdf-upload" | "manual-upload">("chapters");
  const openStory = (storyId: string) => {
    setSelectedStoryId(storyId);
    setDetailInitialTab("chapters");
    setActiveTab("story-details");
  };

  useEffect(() => {
    const unsub = authApi.subscribe((state) => {
      setIsAuthenticated(state.isAuthenticated);
    });
    return () => unsub();
  }, []);

  const handleOpenUserWeb = (storyId?: string, chapterId?: string) => {
    const target = new URL(getUserWebBaseUrl());
    if (storyId) target.searchParams.set("story", storyId);
    if (storyId && chapterId) target.searchParams.set("chapter", chapterId);
    window.open(target.toString(), "_blank", "noopener,noreferrer");
  };

  if (!isAuthenticated) {
    return <AdminLoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <AdminLayout
      activeTab={activeTab}
      onTabChange={(tab) => setActiveTab(tab)}
      onNavigateToUserWeb={() => handleOpenUserWeb()}
      onLogout={() => {
        authApi.logout();
        setIsAuthenticated(false);
      }}
    >
      {activeTab === "dashboard" && (
        <AdminAnalyticsView
          onSelectStory={(storyId) => {
            setSelectedStoryId(storyId);
            setDetailInitialTab("chapters");
            setActiveTab("story-details");
          }}
          onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
        />
      )}

      {activeTab === "stories" && (
        <AdminStoryListView
          onImportNewStory={() => setActiveTab("upload")}
          onSelectStoryForUpload={(storyId) => {
            setSelectedStoryId(storyId);
            setDetailInitialTab("pdf-upload");
            setActiveTab("story-details");
          }}
          onSelectStoryForDetails={(storyId) => {
            setSelectedStoryId(storyId);
            setDetailInitialTab("chapters");
            setActiveTab("story-details");
          }}
          onPreviewOnUserWeb={(storyId) => {
            handleOpenUserWeb(storyId);
          }}
        />
      )}

      {activeTab === "upload" && <AdminPDFUploadStudio onSuccess={openStory} />}

      {activeTab === "story-details" && (
        <AdminStoryDetailView
          key={selectedStoryId}
          storyId={selectedStoryId}
          initialTab={detailInitialTab}
          onBack={() => setActiveTab("stories")}
          onOpenStory={openStory}
          onReadChapterOnWeb={(storyId, chapterId) => {
            handleOpenUserWeb(storyId, chapterId);
          }}
        />
      )}
    </AdminLayout>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AdminAppContent />
    </ToastProvider>
  );
}

export default App;
