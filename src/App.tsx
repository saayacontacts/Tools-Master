import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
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
import { AllToolsPage } from './pages/Tools/AllToolsPage';
import { PopularToolsPage } from './pages/Tools/PopularToolsPage';
import { ToolPage } from './pages/Tools/ToolPage';

export default function App() {
  return (
    <BrowserRouter>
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
          <Route path="/mobile-upload" element={<MobileUploadPage />} />
          <Route path="/mobile-upload/" element={<MobileUploadPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
