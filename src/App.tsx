import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
import { BlogCategoryPage } from './pages/Blog/BlogCategoryPage';
import { BlogHomePage } from './pages/Blog/BlogHomePage';
import { BlogPostPage } from './pages/Blog/BlogPostPage';
import { CategoriesIndexPage } from './pages/Categories/CategoriesIndexPage';
import { CategoryPage } from './pages/Categories/CategoryPage';
import { HomePage } from './pages/Home/HomePage';
import { AboutPage } from './pages/Legal/AboutPage';
import { ContactPage } from './pages/Legal/ContactPage';
import { CookiePolicyPage } from './pages/Legal/CookiePolicyPage';
import { DisclaimerPage } from './pages/Legal/DisclaimerPage';
import { HtmlSitemapPage } from './pages/Legal/HtmlSitemapPage';
import { NotFoundPage } from './pages/Legal/NotFoundPage';
import { PrivacyPolicyPage } from './pages/Legal/PrivacyPolicyPage';
import { TermsPage } from './pages/Legal/TermsPage';
import { MobileUploadPage } from './pages/MobileUpload/MobileUploadPage';
import { QrDropPage } from './pages/MobileUpload/QrDropPage';
import { QrMobilePrintPage } from './pages/QrMobilePrint/QrMobilePrintPage';
import { QrMobilePrintUploadPage } from './pages/QrMobilePrint/QrMobilePrintUploadPage';
import { DocumentPreviewModal } from './features/qrTray/DocumentPreviewModal';
import { QrDropHubModal } from './features/qrTray/QrDropHubModal';
import { QrTrayProvider } from './features/qrTray/QrTrayContext';
import { QrTraySidebar } from './features/qrTray/QrTraySidebar';
import { AllToolsPage } from './pages/Tools/AllToolsPage';
import { PopularToolsPage } from './pages/Tools/PopularToolsPage';
import { ToolPage } from './pages/Tools/ToolPage';

export default function App() {
  return (
    <BrowserRouter>
      <QrTrayProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tools" element={<AllToolsPage />} />
            <Route path="/tools/" element={<AllToolsPage />} />
            <Route path="/tools/:slug" element={<ToolPage />} />
            <Route path="/tools/:slug/" element={<ToolPage />} />
            <Route path="/categories" element={<CategoriesIndexPage />} />
            <Route path="/categories/" element={<CategoriesIndexPage />} />
            <Route path="/categories/:slug" element={<CategoryPage />} />
            <Route path="/categories/:slug/" element={<CategoryPage />} />
            <Route path="/popular" element={<PopularToolsPage />} />
            <Route path="/popular/" element={<PopularToolsPage />} />
            <Route path="/blog" element={<BlogHomePage />} />
            <Route path="/blog/" element={<BlogHomePage />} />
            <Route path="/blog/category/:slug" element={<BlogCategoryPage />} />
            <Route path="/blog/category/:slug/" element={<BlogCategoryPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/blog/:slug/" element={<BlogPostPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/about/" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/contact/" element={<ContactPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/privacy-policy/" element={<PrivacyPolicyPage />} />
            <Route path="/terms-and-conditions" element={<TermsPage />} />
            <Route path="/terms-and-conditions/" element={<TermsPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/disclaimer/" element={<DisclaimerPage />} />
            <Route path="/cookie-policy" element={<CookiePolicyPage />} />
            <Route path="/cookie-policy/" element={<CookiePolicyPage />} />
            <Route path="/sitemap" element={<HtmlSitemapPage />} />
            <Route path="/sitemap/" element={<HtmlSitemapPage />} />
            <Route path="/qr-drop" element={<QrDropPage />} />
            <Route path="/qr-drop/" element={<QrDropPage />} />
            <Route path="/qr-mobile-print" element={<QrMobilePrintPage />} />
            <Route path="/qr-mobile-print/" element={<QrMobilePrintPage />} />
            <Route path="/qr-mobile-print/upload" element={<QrMobilePrintUploadPage />} />
            <Route path="/qr-mobile-print/upload/" element={<QrMobilePrintUploadPage />} />
            <Route path="/mobile-upload" element={<MobileUploadPage />} />
            <Route path="/mobile-upload/" element={<MobileUploadPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
        <QrDropHubModal />
        <DocumentPreviewModal />
        <QrTraySidebar />
      </QrTrayProvider>
    </BrowserRouter>
  );
}
