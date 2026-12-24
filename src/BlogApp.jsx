import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { SiteProvider } from './lib/SiteContext';
import { ThemeProvider } from './lib/ThemeContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import PostDetailPage from './pages/PostDetailPage';
import CategoryPage from './pages/CategoryPage';
import TagPage from './pages/TagPage';
import SearchPage from './pages/SearchPage';
import CvPage from './pages/CvPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import RequireAdmin from './pages/admin/RequireAdmin';
import AdminLayout from './pages/admin/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import PostsAdminPage from './pages/admin/PostsAdminPage';
import PostEditorPage from './pages/admin/PostEditorPage';
import CategoriesAdminPage from './pages/admin/CategoriesAdminPage';
import CommentsAdminPage from './pages/admin/CommentsAdminPage';
import AdsAdminPage from './pages/admin/AdsAdminPage';
import MediaAdminPage from './pages/admin/MediaAdminPage';
import CvAdminPage from './pages/admin/CvAdminPage';
import MessagesAdminPage from './pages/admin/MessagesAdminPage';
import SettingsAdminPage from './pages/admin/SettingsAdminPage';

export default function BlogApp() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout showSidebar />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/post/:slug" element={<PostDetailPage />} />
                <Route path="/category/:slug" element={<CategoryPage />} />
                <Route path="/tag/:slug" element={<TagPage />} />
                <Route path="/search" element={<SearchPage />} />
              </Route>

              <Route element={<Layout showSidebar={false} />}>
                <Route path="/cv" element={<CvPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />

              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="posts" element={<PostsAdminPage />} />
                <Route path="posts/new" element={<PostEditorPage />} />
                <Route path="posts/:id" element={<PostEditorPage />} />
                <Route path="categories" element={<CategoriesAdminPage />} />
                <Route path="comments" element={<CommentsAdminPage />} />
                <Route path="ads" element={<AdsAdminPage />} />
                <Route path="media" element={<MediaAdminPage />} />
                <Route path="cv" element={<CvAdminPage />} />
                <Route path="messages" element={<MessagesAdminPage />} />
                <Route path="settings" element={<SettingsAdminPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SiteProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
