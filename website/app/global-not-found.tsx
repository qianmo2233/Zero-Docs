import { MissingPage } from '@/components/missing-page';
import './global.css';

export default function NotFound() {
  return (
    <html lang="en" className="dark">
      <body className="bg-fd-background"><MissingPage /></body>
    </html>
  );
}
