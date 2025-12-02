import React from "react";
import { BackButton } from "../FocusedPostBanner/BackButton";
import { UserAvatar } from "../FocusedPostBanner/UserAvatar";
import { PostContent } from "../FocusedPostBanner/PostContent";
import { AssessmentButton } from "../FocusedPostBanner/AssessmentButton";
import { FocusedPostBannerProps } from "../FocusedPostBanner/types";
import {
  getBannerStyle,
  getUserInfoStyle,
  getUserNameStyle,
  getTimeStyle,
} from "../FocusedPostBanner/styles";

export function FocusedPostBanner({
  focusedPost,
  onBack,
  onShowLikabilityModal,
}: FocusedPostBannerProps) {
  return (
    <div style={getBannerStyle()}>
      <BackButton onClick={onBack} />
      <div style={{ marginLeft: "40px" }}>
        <div style={getUserInfoStyle()}>
          <UserAvatar user={focusedPost.user} />
          <div>
            <h4 style={getUserNameStyle()}>{focusedPost.user}</h4>
            <div style={getTimeStyle()}>{focusedPost.time}</div>
          </div>
        </div>
        <PostContent content={focusedPost.content} />
        <AssessmentButton
          hasLikability={focusedPost.hasLikability}
          likability={focusedPost.likability}
          onClick={onShowLikabilityModal}
        />
      </div>
    </div>
  );
}
