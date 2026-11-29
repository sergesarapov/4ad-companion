import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { OfflineIndicator } from '../src/components/OfflineIndicator';

const setOnline = (online: boolean): void => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  });
};

describe('OfflineIndicator', () => {
  afterEach(() => setOnline(true));

  it('shows nothing while online', () => {
    setOnline(true);
    render(<OfflineIndicator />);
    expect(screen.queryByText('Offline')).not.toBeInTheDocument();
  });

  it('appears when the connection drops and goes away when it returns', () => {
    setOnline(true);
    render(<OfflineIndicator />);

    setOnline(false);
    expect(screen.getByText('Offline')).toBeInTheDocument();

    setOnline(true);
    expect(screen.queryByText('Offline')).not.toBeInTheDocument();
  });

  it('shows immediately when the app opens without a connection', () => {
    setOnline(false);
    render(<OfflineIndicator />);
    expect(screen.getByText('Offline')).toBeInTheDocument();
  });
});
