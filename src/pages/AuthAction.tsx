import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { applyActionCode, checkActionCode, signOut } from "firebase/auth";
import { auth, db } from "@/config/firebase";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";

const AuthAction = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [status, setStatus] = useState("verifying");
    const [message, setMessage] = useState("Verifying your request...");
    const actionRan = useRef(false);

    useEffect(() => {
        const handleAction = async () => {
            const mode = searchParams.get("mode");
            const oobCode = searchParams.get("oobCode");

            if (!mode || !oobCode) {
                setStatus("error");
                setMessage("Invalid link. Missing required parameters.");
                return;
            }

            try {
                switch (mode) {
                    // ------------------------------------------------------
                    // VERIFY AND CHANGE EMAIL
                    // ------------------------------------------------------
                    case "verifyAndChangeEmail": {
                        // 1. Fetch new email from action code info
                        const actionCodeInfo = await checkActionCode(auth, oobCode);
                        const newEmail = actionCodeInfo.data.email;

                        if (!newEmail) {
                            throw new Error("New email address not found in verification link.");
                        }

                        // 2. Extract UID from continueUrl safely
                        // continueUrl format: http://localhost:5173/auth/action/{uid}
                        const rawContinue = searchParams.get("continueUrl");
                        let uid: string | null = null;

                        if (rawContinue) {
                            try {
                                const decodedContinue = decodeURIComponent(rawContinue);
                                // Extract UID from URL path (last segment after /auth/action/)
                                const urlParts = decodedContinue.split("/auth/action/");
                                if (urlParts.length > 1) {
                                    uid = urlParts[1].split("?")[0].split("#")[0].trim();
                                } else {
                                    // Fallback: try to get from end of URL
                                    uid = decodedContinue.split("/").pop()?.split("?")[0].split("#")[0].trim() || null;
                                }
                            } catch (e) {
                                console.error("Error decoding continueUrl:", e);
                            }
                        }

                        // If UID not found in continueUrl, try to get from current user
                        if (!uid && auth.currentUser) {
                            uid = auth.currentUser.uid;
                        }

                        if (!uid) {
                            throw new Error("User ID missing. Please ensure you're logged in or the verification link is valid.");
                        }

                        // 3. Apply Firebase email update (this updates Firebase Auth email)
                        await applyActionCode(auth, oobCode);

                        // 4. Update Firestore with new email
                        try {
                            const userRef = doc(db, "users", uid);
                            await updateDoc(userRef, {
                                email: newEmail,
                                updatedAt: serverTimestamp(),
                                lastActive: serverTimestamp(),
                            });
                        } catch (firestoreError: any) {
                            console.error("Firestore update error:", firestoreError);
                            // Email is already updated in Firebase Auth, so we continue
                            // but log the Firestore error
                        }

                        setStatus("success");
                        setMessage(
                            `Your email has been updated to ${newEmail}. Please log in again.`
                        );

                        // Security requirement after sensitive change - logout user
                        try {
                            await signOut(auth);
                        } catch (logoutError) {
                            console.error("Logout error:", logoutError);
                            // Continue even if logout fails
                        }

                        setTimeout(() => navigate("/"), 5000);
                        break;
                    }

                    // ------------------------------------------------------
                    // RESET PASSWORD
                    // ------------------------------------------------------
                    case "resetPassword": {
                        navigate(`/reset-password?oobCode=${oobCode}&mode=resetPassword`);
                        break;
                    }

                    // ------------------------------------------------------
                    // VERIFY EMAIL
                    // ------------------------------------------------------
                    case "verifyEmail": {
                        await applyActionCode(auth, oobCode);
                        setStatus("success");
                        setMessage("Your email has been verified successfully.");
                        setTimeout(() => navigate("/"), 3000);
                        break;
                    }

                    default:
                        setStatus("error");
                        setMessage("Unsupported action type.");
                }
            } catch (error: any) {
                console.error("Firebase Auth Action Error:", error);
                setStatus("error");

                if (error.code === "auth/invalid-action-code") {
                    setMessage(
                        "This link has expired or has already been used. Please request a new one."
                    );
                } else {
                    setMessage("An unexpected error occurred. Please try again.");
                }
            }
        };

        if (!actionRan.current) {
            actionRan.current = true;
            handleAction();
        }
    }, [searchParams, navigate]);

    // ------------------------------------------------------
    // UI Section
    // ------------------------------------------------------

    const getStatusColor = () => {
        if (status === "success") return "text-green-600";
        if (status === "error") return "text-red-600";
        return "text-gray-600";
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="p-8 bg-white rounded-lg shadow-md max-w-md text-center">
                <h1 className="text-2xl font-bold mb-4">Account Action</h1>
                <p className={`text-lg ${getStatusColor()}`}>{message}</p>

                {status !== "verifying" && (
                    <button
                        onClick={() => navigate("/")}
                        className="mt-6 px-4 py-2 bg-blue-900 text-white rounded-md hover:bg-blue-800"
                    >
                        Go to Homepage
                    </button>
                )}
            </div>
        </div>
    );
};

export default AuthAction;
