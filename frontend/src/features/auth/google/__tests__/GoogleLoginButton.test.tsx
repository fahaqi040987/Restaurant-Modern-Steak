// File: frontend/src/features/auth/google/GoogleLoginButton.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GoogleLoginButton } from '@/features/auth/google/GoogleLoginButton';

describe('GoogleLoginButton', () => {
  beforeEach(() => {
    // Mock window.location so the OAuth redirect can be inspected
    delete (window as any).location;
    (window as any).location = { href: '', origin: 'http://localhost:3000' };
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders with Google branding', () => {
    render(<GoogleLoginButton />);

    expect(screen.getByText(/Sign in with Google/i)).toBeInTheDocument();
  });

  it('shows loading state when clicked', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');

    render(<GoogleLoginButton />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(screen.getByText(/Connecting.../i)).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  it('calls onError when Google OAuth fails', async () => {
    const onError = vi.fn();

    // Missing client ID must surface through onError
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');

    render(<GoogleLoginButton onError={onError} />);

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith('Google Client ID not configured');
    });
  });

  it('redirects to Google OAuth on click', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');

    render(<GoogleLoginButton />);

    fireEvent.click(screen.getByRole('button'));

    expect(window.location.href).toContain('accounts.google.com');
    expect(window.location.href).toContain('client_id=test-client-id');
    expect(window.location.href).toContain('redirect_uri=');
  });

  it('stores state in sessionStorage', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');

    render(<GoogleLoginButton />);

    fireEvent.click(screen.getByRole('button'));

    expect(sessionStorage.getItem('google_oauth_state')).toBeTruthy();
    expect(sessionStorage.getItem('google_oauth_state')!.length).toBeGreaterThan(10);
  });
});
