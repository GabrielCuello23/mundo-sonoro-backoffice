import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { YoutubeBeatDiscoveryPanel } from './youtube-beat-discovery-panel';
import { discoverYoutubeBeats, getYoutubeBeatSearches, type YoutubeBeatSearch } from './admin-tools-api';

vi.mock('@/providers/language-provider', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'es' }) }));
vi.mock('./admin-tools-api', () => ({ getYoutubeBeatSearches: vi.fn(), discoverYoutubeBeats: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const run: YoutubeBeatSearch = {
  id: 'search', beatType: 'trap', dateFrom: '2026-11-01', dateTo: '2026-11-30', maxResults: 10,
  status: 'RUNNING', videosFound: 0, videosAdded: 0, producersAdded: 0,
  errorCode: null, startedAt: '2026-12-01T12:00:00Z', finishedAt: null,
};
const clients: QueryClient[] = [];
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clients.push(client);
  render(<QueryClientProvider client={client}><YoutubeBeatDiscoveryPanel /></QueryClientProvider>);
  return client;
}
async function fill() {
  await waitFor(() => expect(getYoutubeBeatSearches).toHaveBeenCalled());
  fireEvent.change(screen.getByLabelText('beatSearchType'), { target: { value: '  trap  ' } });
  fireEvent.change(screen.getByLabelText('beatSearchDateFrom'), { target: { value: '2026-11-01' } });
  fireEvent.change(screen.getByLabelText('beatSearchDateTo'), { target: { value: '2026-11-30' } });
  fireEvent.change(screen.getByLabelText('beatSearchLimit'), { target: { value: '10' } });
}

describe('YouTube discovery controls', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getYoutubeBeatSearches).mockResolvedValue({ available: true, items: [] });
  });
  afterEach(() => {
    cleanup();
    clients.splice(0).forEach((client) => client.clear());
  });

  it('submits the chosen type, dates and result limit and prevents another run while searching', async () => {
    vi.mocked(discoverYoutubeBeats).mockImplementation(async () => {
      vi.mocked(getYoutubeBeatSearches).mockResolvedValue({ available: true, items: [run] });
      return run;
    });
    mount();
    await fill();
    await waitFor(() => expect(screen.getByRole('button', { name: 'beatSearchStart' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'beatSearchStart' }));
    await waitFor(() => expect(discoverYoutubeBeats).toHaveBeenCalledWith({ beatType: 'trap', dateFrom: '2026-11-01', dateTo: '2026-11-30', maxResults: 10 }, expect.anything()));
    await waitFor(() => expect(screen.getByRole('button', { name: 'beatSearchRunning' })).toBeDisabled());
  });

  it('explains an unavailable connection and keeps discovery disabled', async () => {
    vi.mocked(getYoutubeBeatSearches).mockResolvedValue({ available: false, items: [] });
    mount();
    await fill();
    expect(await screen.findByText('beatSearchUnavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'beatSearchStart' })).toBeDisabled();
    expect(discoverYoutubeBeats).not.toHaveBeenCalled();
  });

  it('rejects an inverted date range before calling the API', async () => {
    mount();
    await fill();
    fireEvent.change(screen.getByLabelText('beatSearchDateFrom'), { target: { value: '2026-12-01' } });
    fireEvent.submit(screen.getByRole('button', { name: 'beatSearchStart' }).closest('form')!);
    expect(toast.error).toHaveBeenCalledWith('beatSearchInvalidDates');
    expect(discoverYoutubeBeats).not.toHaveBeenCalled();
  });

  it('refreshes the producers when a run completes and displays the saved counters', async () => {
    vi.mocked(getYoutubeBeatSearches).mockResolvedValue({ available: true, items: [{ ...run, status: 'COMPLETED', videosFound: 10, videosAdded: 7, producersAdded: 3 }] });
    const client = mount();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    expect(await screen.findByText('beatSearchCompleted')).toBeInTheDocument();
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['youtube-producer-prospects'] }));
    expect(screen.getByText(/beatSearchVideosAdded.*7/)).toHaveTextContent('beatSearchProducersAdded: 3');
  });

  it('translates a quota failure rather than displaying a raw provider error', async () => {
    vi.mocked(getYoutubeBeatSearches).mockResolvedValue({ available: true, items: [{ ...run, status: 'FAILED', errorCode: 'YOUTUBE_QUOTA' }] });
    mount();
    expect(await screen.findByText('beatSearchQuotaError')).toBeInTheDocument();
  });
});
