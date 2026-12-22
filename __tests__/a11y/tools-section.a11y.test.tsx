import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { ToolsSection } from '@/components/tools-section';

describe('ToolsSection accessibility', () => {
  it('has no detectable a11y violations', async () => {
    const { container } = render(<ToolsSection />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
