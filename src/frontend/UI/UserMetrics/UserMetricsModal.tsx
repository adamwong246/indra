import React from "react";
import { Button, Modal } from "react-bootstrap";
import { BackendContext } from "../../Backend.js";
import { useUserRatings } from "../../hooks/useUserRatings.js";
import { BaseColor } from "../../style/style.js";
import { RatingQuestion } from "./RatingQuestion.jsx";
import { getAllPercentages } from "./ratingCalculations.js";

export function UserMetricsModal({ show, onHide, targetUser, currentUser }) {
  const backend = React.useContext(BackendContext);
  
  const { userRatings, hasRated, allRatings, handleRatingChange } = useUserRatings(
    backend,
    currentUser,
    targetUser,
    show
  );

  if (!targetUser || !currentUser) return null;

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>User Verification - {targetUser.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p style={{ fontSize: "14px", color: "#6c757d", marginBottom: "20px" }}>
          Help verify this user by answering these questions:
        </p>

        <RatingQuestion
          title="1. Is this person who they say they are?"
          metric="isWhoTheySay"
          value={userRatings.isWhoTheySay}
          onRatingChange={handleRatingChange}
          baseColor={BaseColor}
          percentages={getAllPercentages(allRatings, "isWhoTheySay")}
        />
        
        <RatingQuestion
          title="2. Is this person's birthdate accurate?"
          metric="isBirthdateAccurate"
          value={userRatings.isBirthdateAccurate}
          onRatingChange={handleRatingChange}
          baseColor={BaseColor}
          percentages={getAllPercentages(allRatings, "isBirthdateAccurate")}
        />
        
        <RatingQuestion
          title="3. Is this user machine or human?"
          metric="isHuman"
          value={userRatings.isHuman}
          onRatingChange={handleRatingChange}
          baseColor={BaseColor}
          percentages={getAllPercentages(allRatings, "isHuman")}
        />

        {hasRated && (
          <div
            style={{
              marginTop: "15px",
              padding: "10px",
              backgroundColor: "#d4edda",
              borderRadius: "4px",
              color: "#155724",
              fontSize: "14px",
            }}
          >
            Thank you for your ratings!
          </div>
        )}

        {allRatings.length > 0 && (
          <>
            <hr />
            <h5>All Ratings ({allRatings.length})</h5>
            {allRatings.map((rating, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  margin: "5px 0",
                  fontSize: "14px",
                }}
              >
                <span>User {rating.raterUid}</span>
                <span>
                  {rating.ratings.isWhoTheySay !== null
                    ? rating.ratings.isWhoTheySay
                      ? "Yes"
                      : "No"
                    : "?"}{" "}
                  /
                  {rating.ratings.isBirthdateAccurate !== null
                    ? rating.ratings.isBirthdateAccurate
                      ? "Yes"
                      : "No"
                    : "?"}{" "}
                  /
                  {rating.ratings.isHuman !== null
                    ? rating.ratings.isHuman
                      ? "Human"
                      : "Machine"
                    : "?"}
                </span>
              </div>
            ))}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
