// File: frontend/src/features/auth/google/RejectedPage.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RejectedPage } from '@/features/auth/google/RejectedPage';

describe('RejectedPage', () => {
  it('renders without retry date', () => {
    render(<RejectedPage />);

    expect(screen.getByText(/Account Previously Rejected/i)).toBeInTheDocument();
    expect(screen.getByText(/previously declined/i)).toBeInTheDocument();
    expect(screen.queryByText(/Retry Available After/i)).not.toBeInTheDocument();
  });

  it('renders retry date within 24 hours as "today at ..."', () => {
    const soon = new Date();
    soon.setHours(soon.getHours() + 5);

    render(<RejectedPage retryAfter={soon.toISOString()} />);

    expect(screen.getByText(/Retry Available After/i)).toBeInTheDocument();
    expect(screen.getByText(/today at/i)).toBeInTheDocument();
  });

  it('renders retry date beyond 24 hours as an explicit date', () => {
    const later = new Date();
    later.setHours(later.getHours() + 25);

    render(<RejectedPage retryAfter={later.toISOString()} />);

    expect(screen.getByText(/Retry Available After/i)).toBeInTheDocument();
    expect(screen.getByText(/^on /i)).toBeInTheDocument();
  });

  it('displays contact information', () => {
    render(<RejectedPage />);

    expect(screen.getByText(/contact your system administrator/i)).toBeInTheDocument();
    expect(screen.getByText(/attempt to log in again/i)).toBeInTheDocument();
  });

  it('has back to login button', () => {
    render(<RejectedPage />);

    expect(screen.getByRole('button', { name: /back to login/i })).toBeInTheDocument();
  });
});
