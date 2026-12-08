import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LandingBuilder } from './landing-builder';
import type { ProducerLanding } from './landing-api';

vi.mock('@/providers/language-provider', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'es' }) }));

const landing: ProducerLanding = {
  enabled: true, heroTitle: null, heroSubtitle: null, logoUrl: null, coverUrl: null,
  primaryColor: '#123456', secondaryColor: '#abcdef', seoTitle: null, seoDescription: null,
};

describe('storefront color overrides', () => {
  it('keeps section and individual card colors separate and can restore defaults', () => {
    const onChange = vi.fn();
    render(<LandingBuilder landing={landing} colorTargetsUnavailable={false} value={{ version: 1, blocks: [{ id: 'stats', type: 'stats', settings: {} }] }} previewUrl={null} onChange={onChange} onSave={() => {}} saving={false} hasChanges={false} />);
    fireEvent.change(screen.getByLabelText('landingSectionBackground'), { target: { value: '#805020' } });
    fireEvent.change(screen.getAllByLabelText('landingCardColor')[0], { target: { value: '#ffee99' } });
    expect(onChange.mock.lastCall?.[0].blocks[0].settings).toMatchObject({ sectionColor: '#805020', stat1Color: '#ffee99' });
    fireEvent.click(screen.getAllByText('landingUseDefaultColor')[0]);
    expect(onChange.mock.lastCall?.[0].blocks[0].settings).toMatchObject({ sectionColor: '', stat1Color: '#ffee99' });
  });

  it('stores individual beat overrides by ID and leaves other items untouched', () => {
    const onChange = vi.fn();
    render(<LandingBuilder landing={landing} colorTargets={{ beats: [{ id: 'beat-1', label: 'Primer beat' }, { id: 'beat-2', label: 'Segundo beat' }], licenses: [] }} colorTargetsUnavailable={false} value={{ version: 1, blocks: [{ id: 'catalog', type: 'catalog', settings: {} }] }} previewUrl={null} onChange={onChange} onSave={() => {}} saving={false} hasChanges={false} />);
    const firstItem = screen.getByText('Primer beat').parentElement!;
    fireEvent.change(within(firstItem).getByLabelText('landingItemBackground'), { target: { value: '#805020' } });
    fireEvent.change(within(firstItem).getByLabelText('landingItemButton'), { target: { value: '#ffffff' } });
    expect(onChange.mock.lastCall?.[0].blocks[0].settings).toMatchObject({ 'beatCardColor:beat-1': '#805020', 'beatButtonColor:beat-1': '#ffffff' });
    expect(onChange.mock.lastCall?.[0].blocks[0].settings['beatCardColor:beat-2']).toBeUndefined();
  });

});
