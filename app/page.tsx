'use client';

import 'viem/window';
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { hexer } from '@/lib/utils';
import { Address, formatEther } from 'viem';
import { sepolia } from 'viem/chains';

export default function Page() {
    const [isLoading, setIsLoading] = useState(false);
    const [account, setAccount] = useState<Address | null>(null);
    const [balance, setBalance] = useState<string | null>(null);
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const connected = !!account;
    const [user, setUser] = useState<{ address: Address; createdAt: number } | null>(null);

    useEffect(() => {
        (async () => {
            if (!window.ethereum) return;

            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [
                    {
                        chainId: '0xaa36a7' // sepolia
                    }
                ]
            });

            const accounts = await window.ethereum.request({
                method: 'eth_accounts',
            })

            const account = accounts[0] as Address;

            const balance = await window.ethereum.request({
                method: 'eth_getBalance',
                params: [
                    account,
                    'latest' as const,
                ],
            });
            setBalance(formatEther(BigInt(balance))); // convert to ETH
            setAccount(account);
        })()
    }, []);

    useEffect(() => {
        if (!accessToken) return;
        (async () => {
            const userResponse = await fetch('/api/users/me', {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });
            const userData = await userResponse.json();

            setUser(userData);
        })();
    }, [accessToken]);

    const handleConnect = async () => {
        setIsLoading(true);
        if (!window.ethereum) return;

        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [
                {
                    chainId: '0xaa36a7' // sepolia
                }
            ]
        });

        await window.ethereum.request({
            method: 'wallet_requestPermissions',
            params: [
                {
                    eth_accounts: {},
                }
            ]
        })
        const accounts = await window.ethereum.request({
            method: 'eth_accounts',
        });
        const balance = await window.ethereum.request({
            method: 'eth_getBalance',
            params: [
                accounts[0],
                'latest' as const,
            ],
        });
        setAccount(accounts[0]);
        setBalance(formatEther(BigInt(balance))); // convert to ETH
        setIsLoading(false);
    }
    const handleDisconnect = async () => {
        if (!window.ethereum) return;
        await window.ethereum.request({
            method: "wallet_revokePermissions",
            params: [
                {
                    eth_accounts: {},
                }
            ]
        })
        setAccount(null);
        handleLogout();
    }

    const handleLogin = async () => {
        if (!window.ethereum) return;
        if (!account) return;

        const nonceResponse = await fetch('/api/auth/nonce', {
            method: 'POST',
            body: JSON.stringify({ address: account }),
        });
        const nonceData = await nonceResponse.json();

        const hex = hexer(JSON.stringify(nonceData));
        const signature = await window.ethereum.request({
            method: "personal_sign",
            params: [
                hex,
                account,
            ]
        })

        const response = await fetch('/api/auth/sign-in', {
            method: 'POST',
            body: JSON.stringify({ message: hex, address: account, signature }),
        });
        const data = await response.json();
        setAccessToken(data.token);

        const userResponse = await fetch('/api/users/me', {
            headers: {
                Authorization: `Bearer ${data.token}`,
            },
        });
        const userData = await userResponse.json();
        setUser(userData);
    }

    const handleLogout = async () => {
        setAccessToken(null);
        setUser(null);
    }

    return <main className="flex flex-col items-center justify-center h-screen">
        <div className="flex flex-row gap-4 mb-8">
            <Button size="lg" onClick={handleConnect} disabled={connected || isLoading} >Connect Wallet</Button>
            <Button size="lg" onClick={handleDisconnect} disabled={!connected || isLoading} >Disconnect Wallet</Button>
        </div>
        {
            connected ? (
                <div >
                    <div>Chain: {sepolia.name}</div>
                    <div>Account: {account}</div>
                    <div>Balance: {balance?.toString()} ETH</div>
                    <div>Logged in: {accessToken ? 'Yes' : 'No'}</div>
                    {
                        user ? (
                            <div>User: {user?.address} created at {user?.createdAt ? new Date(user.createdAt).toLocaleString() : 'N/A'}</div>
                        ) : null
                    }
                    <div className="flex justify-center gap-4">
                        <Button size="lg" onClick={handleLogin} disabled={isLoading || !!accessToken} >Login with Wallet</Button>
                        <Button size="lg" onClick={handleLogout} disabled={isLoading || !accessToken} >Logout</Button>
                    </div>
                </div>
            ) : null
        }
    </main>

}