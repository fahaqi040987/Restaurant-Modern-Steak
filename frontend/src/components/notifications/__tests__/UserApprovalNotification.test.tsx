// File: frontend/src/components/notifications/UserApprovalNotification.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserApprovalNotification } from '@/components/notifications/UserApprovalNotification';

const mockNotification = {
  id: 'notif-1',
  metadata: {
    userId: 'user-1',
    userName: 'John Doe',
    userEmail: 'john@example.com',
    loginTime: new Date().toISOString(),
  },
};

describe('UserApprovalNotification', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        mutations: {
          retry: false,
        },
      },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('displays user information', () => {
    render(<UserApprovalNotification notification={mockNotification} />, { wrapper });

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    // Name and email share one paragraph, so match on the paragraph content
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'P' && (el.textContent ?? '').includes('john@example.com')
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/Requested access/i)).toBeInTheDocument();
  });

  it('shows role dropdown with all options', async () => {
    const user = userEvent.setup();

    render(<UserApprovalNotification notification={mockNotification} />, { wrapper });

    await user.click(screen.getByRole('combobox'));

    for (const role of ['Admin', 'Manager', 'Server', 'Counter', 'Kitchen']) {
      expect(await screen.findByRole('option', { name: role })).toBeInTheDocument();
    }
  });

  it('calls onApproved when approve is clicked', async () => {
    const onApproved = vi.fn();

    render(
      <UserApprovalNotification notification={mockNotification} onApproved={onApproved} />,
      { wrapper }
    );

    fireEvent.click(screen.getByRole('button', { name: /approve/i }));

    await waitFor(() => {
      expect(onApproved).toHaveBeenCalled();
    });
  });

  it('shows confirmation on first reject click', () => {
    render(<UserApprovalNotification notification={mockNotification} />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /reject/i }));

    expect(screen.getByText(/confirm\?/i)).toBeInTheDocument();
  });

  it('calls onRejected when reject is confirmed', async () => {
    const onRejected = vi.fn();

    render(
      <UserApprovalNotification notification={mockNotification} onRejected={onRejected} />,
      { wrapper }
    );

    const rejectButton = screen.getByRole('button', { name: /reject/i });

    fireEvent.click(rejectButton);
    expect(screen.getByText(/confirm\?/i)).toBeInTheDocument();

    fireEvent.click(rejectButton);

    await waitFor(() => {
      expect(onRejected).toHaveBeenCalled();
    });
  });
});
