import { render, screen } from '../utils/test-utils';
import { ToolsSection } from '@/components/tools-section';

describe('ToolsSection', () => {
  it('lists the current setup tools', () => {
    render(<ToolsSection />);

    expect(
      screen.getByRole('button', { name: 'Search for Grok Build on Google' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search for ZCode on Google' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Search for Grafana on Google' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search for cwebp on Google' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Search for ImageMagick on Google' })
    ).toBeInTheDocument();

    const grok = screen.getByRole('button', { name: 'Search for Grok Build on Google' });
    const zcode = screen.getByRole('button', { name: 'Search for ZCode on Google' });
    expect(grok.compareDocumentPosition(zcode) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.queryByText('Cursor AI')).not.toBeInTheDocument();
    expect(screen.queryByText('React DevTools')).not.toBeInTheDocument();
    expect(screen.queryByText('SVGO/ImageOptim')).not.toBeInTheDocument();
  });

  it('shows Grafana and ZCode icons from the attached artwork', () => {
    render(<ToolsSection />);

    const grafana = screen.getByRole('button', { name: 'Search for Grafana on Google' });
    const zcode = screen.getByRole('button', { name: 'Search for ZCode on Google' });

    expect(grafana.querySelector('img')).toHaveAttribute('src', '/icons/grafana.webp');
    expect(zcode.querySelector('img')).toHaveAttribute('src', '/icons/zcode.webp');
  });

  it('shows the ImageMagick wand icon', () => {
    render(<ToolsSection />);

    const imagemagick = screen.getByRole('button', { name: 'Search for ImageMagick on Google' });
    expect(imagemagick.querySelector('img')).toHaveAttribute('src', '/icons/imagemagick.webp');
  });
});
