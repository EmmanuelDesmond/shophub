import React, { useEffect, useRef, useState } from 'react';
import { apiCall } from '@/store/index';

interface GoogleCredentialResponse {
    credential?: string;
}

interface GoogleIdentity {
    accounts: {
        id: {
            initialize: (options: {
                client_id: string;
                callback: (response: GoogleCredentialResponse) => void;
            }) => void;
            renderButton: (element: HTMLElement, options: {
                theme: 'outline';
                size: 'large';
                text: 'continue_with';
                shape: 'pill';
                width: number;
            }) => void;
        };
    };
}

declare global {
    interface Window {
        google?: GoogleIdentity;
    }
}

interface GoogleSignInButtonProps {
    onCredential: (credential: string) => void;
}

const GOOGLE_SCRIPT_ID = 'google-identity-services';

const loadGoogleScript = () => new Promise<void>((resolve, reject) => {
    if (window.google?.accounts.id) {
        resolve();
        return;
    }

    const existingScript = document.getElementById(GOOGLE_SCRIPT_ID) as HTMLScriptElement | null;
    const script = existingScript || document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('Google sign-in failed to load.')), { once: true });

    if (!existingScript) {
        script.id = GOOGLE_SCRIPT_ID;
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
    }
});

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onCredential }) => {
    const buttonRef = useRef<HTMLDivElement>(null);
    const credentialHandler = useRef(onCredential);
    const [status, setStatus] = useState('Loading Google sign-in...');

    credentialHandler.current = onCredential;

    useEffect(() => {
        let active = true;

        const initialize = async () => {
            try {
                const config = await apiCall('/auth/google/config');
                const clientId = config?.data?.clientId;
                if (!clientId) {
                    setStatus('Google sign-in is not configured yet.');
                    return;
                }

                await loadGoogleScript();
                if (!active || !buttonRef.current || !window.google) return;

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: (response) => {
                        if (!response.credential) {
                            setStatus('Google sign-in did not return a credential. Please try again.');
                            return;
                        }
                        credentialHandler.current(response.credential);
                    }
                });
                window.google.accounts.id.renderButton(buttonRef.current, {
                    theme: 'outline',
                    size: 'large',
                    text: 'continue_with',
                    shape: 'pill',
                    width: Math.min(400, Math.max(240, buttonRef.current.clientWidth))
                });
                setStatus('');
            } catch {
                if (active) setStatus('Google sign-in could not be loaded. Please use email and password.');
            }
        };

        void initialize();
        return () => {
            active = false;
        };
    }, []);

    return (
        <div className="mt-6">
            <div ref={buttonRef} className="flex min-h-10 justify-center" />
            {status && <p role="status" className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{status}</p>}
        </div>
    );
};

export default GoogleSignInButton;
