export interface FocusedPost {
    user?: string;
    time?: string;
    content?: string;
    hasLikability?: boolean;
    likability?: number;
}

export interface BackButtonProps {
    onClick: () => void;
}

export interface UserAvatarProps {
    user?: string;
}

export interface PostContentProps {
    content?: string;
}

export interface AssessmentButtonProps {
    hasLikability?: boolean;
    likability?: number;
    onClick: () => void;
}

export interface FocusedPostBannerProps {
    focusedPost: FocusedPost;
    onBack: () => void;
    onShowLikabilityModal: () => void;
}
