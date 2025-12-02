import React from "react";
import { Form } from "react-bootstrap";
import { BaseColor } from "../../style/style.js";
import { GenderIdentitySquare } from "../GenderIdentitySquare.jsx";

interface AboutModalGenderInfoProps {
  isEditing: boolean;
  sexAssignedAtBirth: string;
  onSexAssignedAtBirthChange: (value: string) => void;
  genderMetrics: {
    genderIdentityMan: number;
    genderIdentityWoman: number;
    anatomicalSexMale: number;
    anatomicalSexFemale: number;
    sexuallyAttractedToMen: number;
    sexuallyAttractedToWomen: number;
    romanticallyAttractedToMen: number;
    romanticallyAttractedToWomen: number;
  };
  onGenderMetricChange: (
    metricMan: number,
    metricWoman: number,
    manKey: string,
    womanKey: string
  ) => void;
  user: any;
}

export function AboutModalGenderInfo({
  isEditing,
  sexAssignedAtBirth,
  onSexAssignedAtBirthChange,
  genderMetrics,
  onGenderMetricChange,
  user,
}: AboutModalGenderInfoProps) {
  return (
    <div style={{ marginTop: "30px" }}>
      <h5 style={{ color: BaseColor, marginBottom: "15px" }}>
        Gender Identity Information
      </h5>
      <div
        style={{
          fontSize: "14px",
          backgroundColor: "#f0f8ff",
          padding: "15px",
          borderRadius: "8px",
        }}
      >
        {/* Sex Assigned at Birth Field */}
        <div style={{ marginBottom: "15px" }}>
          <strong>Sex Assigned at Birth:</strong>
          {isEditing ? (
            <Form.Select
              value={sexAssignedAtBirth}
              onChange={(e) => onSexAssignedAtBirthChange(e.target.value)}
              style={{ marginTop: "5px", maxWidth: "300px" }}
            >
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Intersex">Intersex</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </Form.Select>
          ) : (
            ` ${user?.sexAssignedAtBirth || "Not specified"}`
          )}
        </div>

        {isEditing ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Gender Identity */}
            <div style={{ textAlign: "center" }}>
              <h6 style={{ color: BaseColor, marginBottom: "10px" }}>
                Gender Identity
              </h6>
              <GenderIdentitySquare
                manValue={genderMetrics.genderIdentityMan}
                womanValue={genderMetrics.genderIdentityWoman}
                onValueChange={(man, woman) =>
                  onGenderMetricChange(
                    man,
                    woman,
                    "genderIdentityMan",
                    "genderIdentityWoman"
                  )
                }
                disabled={!isEditing}
              />
            </div>

            {/* Anatomical Sex */}
            <div style={{ textAlign: "center" }}>
              <h6 style={{ color: BaseColor, marginBottom: "10px" }}>
                Anatomical Sex
              </h6>
              <GenderIdentitySquare
                manValue={genderMetrics.anatomicalSexMale}
                womanValue={genderMetrics.anatomicalSexFemale}
                onValueChange={(man, woman) =>
                  onGenderMetricChange(
                    man,
                    woman,
                    "anatomicalSexMale",
                    "anatomicalSexFemale"
                  )
                }
                disabled={!isEditing}
              />
            </div>

            {/* Sexual Attraction */}
            <div style={{ textAlign: "center" }}>
              <h6 style={{ color: BaseColor, marginBottom: "10px" }}>
                Sexual Attraction
              </h6>
              <GenderIdentitySquare
                manValue={genderMetrics.sexuallyAttractedToMen}
                womanValue={genderMetrics.sexuallyAttractedToWomen}
                onValueChange={(man, woman) =>
                  onGenderMetricChange(
                    man,
                    woman,
                    "sexuallyAttractedToMen",
                    "sexuallyAttractedToWomen"
                  )
                }
                disabled={!isEditing}
              />
            </div>

            {/* Romantic Attraction */}
            <div style={{ textAlign: "center" }}>
              <h6 style={{ color: BaseColor, marginBottom: "10px" }}>
                Romantic Attraction
              </h6>
              <GenderIdentitySquare
                manValue={genderMetrics.romanticallyAttractedToMen}
                womanValue={genderMetrics.romanticallyAttractedToWomen}
                onValueChange={(man, woman) =>
                  onGenderMetricChange(
                    man,
                    woman,
                    "romanticallyAttractedToMen",
                    "romanticallyAttractedToWomen"
                  )
                }
                disabled={!isEditing}
              />
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "15px",
            }}
          >
            <div>
              <strong>Gender Identity - Man:</strong>{" "}
              {user?.genderIdentityMan !== undefined
                ? `${user.genderIdentityMan}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Gender Identity - Woman:</strong>{" "}
              {user?.genderIdentityWoman !== undefined
                ? `${user.genderIdentityWoman}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Anatomical Sex - Male:</strong>{" "}
              {user?.anatomicalSexMale !== undefined
                ? `${user.anatomicalSexMale}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Anatomical Sex - Female:</strong>{" "}
              {user?.anatomicalSexFemale !== undefined
                ? `${user.anatomicalSexFemale}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Sexually Attracted To - Men:</strong>{" "}
              {user?.sexuallyAttractedToMen !== undefined
                ? `${user.sexuallyAttractedToMen}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Sexually Attracted To - Women:</strong>{" "}
              {user?.sexuallyAttractedToWomen !== undefined
                ? `${user.sexuallyAttractedToWomen}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Romantically Attracted To - Men:</strong>{" "}
              {user?.romanticallyAttractedToMen !== undefined
                ? `${user.romanticallyAttractedToMen}%`
                : "Not specified"}
            </div>
            <div>
              <strong>Romantically Attracted To - Women:</strong>{" "}
              {user?.romanticallyAttractedToWomen !== undefined
                ? `${user.romanticallyAttractedToWomen}%`
                : "Not specified"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
