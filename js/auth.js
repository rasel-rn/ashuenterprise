import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    onAuthStateChanged,
    signOut 
} from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// --- অ্যাডমিন লগইন পেজের জন্য ---
const loginForm = document.getElementById('admin-login-form');
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const email = loginForm.email.value;
        const password = loginForm.password.value;
        const errorMsg = document.getElementById('login-error-msg');

        signInWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                // Sign-in successful
                window.location.href = 'admin_dashboard.html';
            })
            .catch((error) => {
                errorMsg.textContent = 'ভুল ইমেইল বা পাসওয়ার্ড।';
                errorMsg.style.display = 'block';
            });
    });
}

// --- ড্যাশবোর্ড ও অন্যান্য অ্যাডমিন পেজের সিকিউরিটির জন্য ---
const protectedPage = document.querySelector('.admin-wrapper');
if (protectedPage) {
    onAuthStateChanged(auth, (user) => {
        if (!user) {
            // User is not logged in, redirect to login page
            window.location.href = 'admin.html';
        } else {
            // User is logged in, show the content
            document.body.style.display = 'block';
        }
    });

    // --- লগআউট বাটন ---
    const logoutButton = document.getElementById('admin-logout-btn');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            signOut(auth).then(() => {
                window.location.href = 'admin.html';
            }).catch((error) => {
                console.error("Logout Error:", error);
            });
        });
    }
}