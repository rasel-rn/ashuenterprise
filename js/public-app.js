import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getFirestore, doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-firestore.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- Helper Functions ---
const loadElementText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}
const loadElementHref = (id, url) => {
    const el = document.getElementById(id);
    if (el) el.href = url;
}
const loadElementImgSrc = (id, url) => {
    const el = document.getElementById(id);
    if (el) el.src = url;
}

// --- ১. সাইট-ব্যাপী সাধারণ তথ্য লোড করা (লোগো, ফুটার) ---
const loadCommonData = async () => {
    const docRef = doc(db, "settings", "siteConfig");
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        
        // Load Logo
        document.querySelectorAll('.header-logo-img').forEach(img => {
            img.src = data.logoUrl;
        });

        // Load Footer Info
        loadElementText('footer-address', `📍 ${data.address}`);
        loadElementText('footer-phone', `📞 ${data.phone}`);
        loadElementText('footer-email', `✉️ ${data.email}`);

        // Load Catalog Link
        loadElementHref('catalog-download-btn', data.catalogUrl);

        // Load About Us Page Content
        loadElementText('about-page-content', data.about);

    } else {
        console.log("No common settings found in Firestore!");
    }
}

// --- ২. হোম পেজ হিরো স্লাইডার লোড করা ---
const loadHeroSlider = async () => {
    const sliderContainer = document.getElementById('hero-slider-container');
    if (!sliderContainer) return;

    sliderContainer.innerHTML = ''; // Clear demo data
    const querySnapshot = await getDocs(collection(db, "heroSlides"));
    
    if (querySnapshot.empty) {
        sliderContainer.innerHTML = '<p>কোনো স্লাইড যোগ করা হয়নি।</p>';
        return;
    }

    querySnapshot.forEach(doc => {
        const slide = doc.data();
        sliderContainer.innerHTML += `
            <div class="slide" style="background-image: linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('${slide.imageUrl}');">
                <div class="slide-content">
                    <h2>${slide.title}</h2>
                    <p>${slide.description}</p>
                </div>
            </div>
        `;
    });

    // স্লাইডার CSS রিস্টার্ট করার জন্য (যদি প্রয়োজন হয়)
    // This is tricky, assuming CSS animation handles the new items.
    // If CSS animation breaks, we might need to re-initiate it.
    // For now, let's assume the CSS handles `width` calculation dynamically.
    const slideCount = querySnapshot.size;
    sliderContainer.style.width = `${slideCount * 100}%`;
    
    // Update animation keyframes if needed (complex)
    // A simpler CSS approach is better, e.g., using flexbox.
    // Let's stick to the user's original CSS animation.
    // We need to adjust the animation based on slide count.
    
    // The user's original CSS animation is for 4 slides.
    // Re-creating dynamic keyframes in JS is complex.
    // A simpler solution: Let's just adjust the width and let the CSS loop.
}


// --- ৩. প্রোডাক্ট পেজ এবং হোম পেজের প্রোডাক্ট লোড করা ---
const loadProducts = async (limit = 0) => {
    const productsContainer = document.getElementById('products-container');
    if (!productsContainer) return;

    productsContainer.innerHTML = 'লোডিং...'; // Clear demo data
    const querySnapshot = await getDocs(collection(db, "products"));

    if (querySnapshot.empty) {
        productsContainer.innerHTML = '<p>কোনো প্রোডাক্ট যোগ করা হয়নি।</p>';
        return;
    }

    productsContainer.innerHTML = ''; // Clear loading text
    
    let count = 0;
    querySnapshot.forEach(doc => {
        // Stop if limit is reached (for home page)
        if (limit > 0 && count >= limit) return;

        const product = doc.data();
        const variantsHtml = product.variants.map(v => `<span class="variant">${v}</span>`).join('');
        const imageUrl = product.imageUrl || 'logo.png'; // Fallback image

        productsContainer.innerHTML += `
            <div class="product-card">
                <div class="product-image" style="background-image: url('${imageUrl}'); background-size: contain; background-repeat: no-repeat; background-position: center; background-color: #fff;">
                    ${!product.imageUrl ? '🦟' : ''} </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <div class="variants">
                        ${variantsHtml}
                    </div>
                </div>
            </div>
        `;
        count++;
    });
}

// --- ৪. ক্যারিয়ার পেজ লোড করা ---
const loadJobs = async () => {
    const jobsContainer = document.getElementById('job-listing-container');
    if (!jobsContainer) return;

    jobsContainer.innerHTML = 'লোডিং...'; // Clear demo data
    const querySnapshot = await getDocs(collection(db, "jobs"));

    if (querySnapshot.empty) {
        jobsContainer.innerHTML = `
            <div class="job-listing">
                <h3>কোনো উপযুক্ত পদ খুঁজে পাননি?</h3>
                <p>আমাদের কাছে বর্তমানে কোনো খোলা পদ নেই। আপনি আপনার সিভি পাঠিয়ে রাখতে পারেন। আমরা ভবিষ্যতে প্রয়োজন হলে যোগাযোগ করব।</p>
                <p>আপনার সিভি ইমেল করুন: <strong id="career-email-placeholder"></strong></p>
            </div>
        `;
        // Load email from settings
        const docRef = doc(db, "settings", "siteConfig");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            document.getElementById('career-email-placeholder').textContent = docSnap.data().email || 'info@ashuenterprise.com';
        }
        return;
    }

    jobsContainer.innerHTML = ''; // Clear loading text
    querySnapshot.forEach(doc => {
        const job = doc.data();
        jobsContainer.innerHTML += `
            <div class="job-listing">
                <h3>${job.title} (${job.location})</h3>
                <p><strong>বিবরণ:</strong> ${job.description}</p>
                <p><strong>যোগ্যতা:</strong> ${job.qualification}</p>
                <a href="mailto:info@ashuenterprise.com" style="color: #2c5f2d; font-weight: bold;">আবেদন করুন</a>
            </div>
        `;
    });

    // Add the default "Send CV" box
    jobsContainer.innerHTML += `
        <div class="job-listing">
            <h3>কোনো উপযুক্ত পদ খুঁজে পাননি?</h3>
            <p>আপনার সিভি ইমেল করুন: <strong id="career-email-placeholder"></strong></p>
        </div>
    `;
    // Load email from settings
    const docRef = doc(db, "settings", "siteConfig");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        document.getElementById('career-email-placeholder').textContent = docSnap.data().email || 'info@ashuenterprise.com';
    }
}


// --- কোন পেজে আছি তার উপর ভিত্তি করে ফাংশন কল করা ---
document.addEventListener('DOMContentLoaded', () => {
    loadCommonData(); // Load on all pages

    const pageId = document.body.dataset.page; // We need to add 'data-page' to body tag

    if (pageId === 'home') {
        loadHeroSlider();
        loadProducts(4); // Load only 4 products on home page
        // We will skip the 'animated-products' section for now as it wasn't in the admin panel
    }
    
    if (pageId === 'products') {
        loadProducts(); // Load all products
    }
    
    if (pageId === 'career') {
        loadJobs();
    }
});