import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Button } from './ui/button';
import { Share2, Copy, Check } from 'lucide-react';

interface SharePopupProps {
    url: string;
    label?: string;
    triggerClassName?: string;
    /** When true, render a lightweight icon-only trigger (no Button wrapper) */
    iconOnly?: boolean;
}

const SharePopup: React.FC<SharePopupProps> = ({ url, label, triggerClassName, iconOnly }) => {
    const [copied, setCopied] = useState(false);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                {iconOnly ? (
                    <div
                        onClick={(e) => e.stopPropagation()}
                        role="button"
                        aria-label={label ? `${label}` : 'Share'}
                        title={label ? `${label}` : 'Share'}
                        className={`${triggerClassName ?? ''} text-gray-500 hover:text-gray-900 transition-colors p-0 cursor-pointer`}
                    >
                        <Share2 className="w-5 h-5" />
                    </div>
                ) : (
                    <Button
                        variant="ghost"
                        size={label ? 'default' : 'icon'}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={label ? `${label}` : 'Share'}
                        title={label ? `${label}` : 'Share'}
                        className={`${triggerClassName ?? ''} text-gray-500 hover:text-gray-900 transition-colors p-0 hover:bg-transparent focus-visible:ring-0 focus-visible:border-transparent`}
                    >
                        <Share2 className={`w-5 h-5 ${label ? 'mr-2' : ''}`} />
                        {label && <span className="text-sm font-medium">{label}</span>}
                    </Button>
                )}
            </PopoverTrigger>

            <PopoverContent className="w-auto max-w-[90vw] p-3" onClick={(e) => e.stopPropagation()}>
                <div>
                    <div className="text-xs text-muted-foreground mb-1">Share Link</div>
                    <div className="flex items-center gap-2">
                        <div className="bg-gray-100 rounded-md px-3 py-2 text-sm break-all whitespace-normal select-all flex-1">{url}</div>
                        <Button
                            onClick={copyToClipboard}
                            size="icon"
                            variant="ghost"
                            aria-label={copied ? 'Copied' : 'Copy link'}
                            title={copied ? 'Copied' : 'Copy link'}
                            className="text-gray-500 hover:text-gray-900 transition-colors p-0 hover:bg-transparent focus-visible:ring-0 focus-visible:border-transparent"
                        >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default SharePopup;
