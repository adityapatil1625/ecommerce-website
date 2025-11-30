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
        return "text-blue-600";
    };

    const getStatusIcon = () => {
        if (status === "success") {
            return (
                <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
            );
        }
        if (status === "error") {
            return (
                <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </div>
            );
        }
        return (
            <div className="w-16 h-16 mx-auto mb-4">
                <svg className="animate-spin h-16 w-16 text-blue-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform transition-all duration-300 overflow-hidden">
                {/* Header */}
                <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-gray-100">
                    <div className="text-center">
                        <div className="inline-flex items-center gap-2 mb-2">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-900 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-lg">
                                H
                            </div>
                            <span className="text-xl font-bold text-blue-900 tracking-tight">
                                Humnabad.in
                            </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Account Action</h1>
                    </div>
                </div>

                {/* Content */}
                <div className="px-6 sm:px-8 py-8 text-center">
                    {getStatusIcon()}
                    <p className={`text-base sm:text-lg font-medium ${getStatusColor()}`}>{message}</p>
                </div>

                {/* Footer */}
                {status !== "verifying" && (
                    <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-4 border-t border-gray-100">
                        <button
                            onClick={() => navigate("/")}
                            className="w-full bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 hover:shadow-lg hover:shadow-blue-900/30 text-white py-3 sm:py-3.5 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 transform active:scale-[0.98]"
                        >
                            Go to Homepage
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AuthAction;
