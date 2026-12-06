// File: frontend/src/features/auth/google/GoogleLinkButton.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GoogleLinkButton } from '@/features/auth/google/GoogleLinkButton';

describe('GoogleLinkButton', () => {
  beforeEach(() => {
    // Mock window.location so the OAuth redirect can be inspected
    delete (window as any).location;
    (window as any).location = { href: '', origin: 'http://localhost:3000' };

    vi.spyOn(Storage.prototype, 'setItem');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('shows link button when not linked', () => {
    render(<GoogleLinkButton linked={false} />);

    expect(screen.getByText(/Link Google Account/i)).toBeInTheDocument();
  });

  it('shows linked state when linked', () => {
    render(<GoogleLinkButton linked={true} googleEmail="test@example.com" />);

    expect(screen.getByText(/Google Account Linked/i)).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /unlink/i })).toBeInTheDocument();
  });

  it('redirects to Google OAuth on link click', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');

    render(<GoogleLinkButton linked={false} />);

    fireEvent.click(screen.getByRole('button', { name: /link google account/i }));

    expect(window.location.href).toContain('accounts.google.com');
    expect(sessionStorage.setItem).toHaveBeenCalledWith('google_link_intent', 'true');
  });

  it('shows confirmation dialog on unlink', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onUnlink = vi.fn();

    render(
      <GoogleLinkButton
        linked={true}
        googleEmail="test@example.com"
        onUnlink={onUnlink}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /unlink/i }));

    expect(confirmSpy).toHaveBeenCalledWith(
      expect.stringContaining('unlink your Google account')
    );
    expect(onUnlink).toHaveBeenCalled();
  });
});
