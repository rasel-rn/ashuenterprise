import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, getDocs, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-storage.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// Helper function to show alerts
const showAlert = (message, type = 'success') => {
    const alertBox = document.getElementById('alert-box');
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;
    alertBox.style.display = 'block';
    setTimeout(() => {
        alertBox.style.display = 'none';
    }, 4000);
}

// Helper function for file upload
const uploadFile = async (file) => {
    if (!file) return null;
    const storageRef = ref(storage, `uploads/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    return downloadURL;
}

// --- ১. সাইট সেটিংস ---
const settingsForm = document.getElementById('settings-form');
const settingsLoader = document.getElementById('settings-loader');

// Load existing settings
const loadSiteSettings = async () => {
    settingsLoader.style.display = 'block';
    const docRef = doc(db, "settings", "siteConfig");
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        settingsForm.address.value = data.address || '';
        settingsForm.phone.value = data.phone || '';
        settingsForm.email.value = data.email || '';
        settingsForm.about.value = data.about || '';
        // Set placeholders for logo and catalog
        if(data.logoUrl) document.getElementById('current-logo').innerHTML = `<img src="${data.logoUrl}" height="50">`;
        if(data.catalogUrl) document.getElementById('current-catalog').innerHTML = `<a href="${data.catalogUrl}" target="_blank">বর্তমান ক্যাটালগ দেখুন</a>`;
    }
    settingsLoader.style.display = 'none';
}

// Save settings
if (settingsForm) {
    settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        settingsLoader.style.display = 'block';

        const logoFile = settingsForm.logo.files[0];
        const catalogFile = settingsForm.catalog.files[0];

        try {
            const logoUrl = await uploadFile(logoFile);
            const catalogUrl = await uploadFile(catalogFile);
            
            const docRef = doc(db, "settings", "siteConfig");
            const docSnap = await getDoc(docRef);
            const existingData = docSnap.exists() ? docSnap.data() : {};

            const settingsData = {
                address: settingsForm.address.value,
                phone: settingsForm.phone.value,
                email: settingsForm.email.value,
                about: settingsForm.about.value,
                logoUrl: logoUrl || existingData.logoUrl, // Keep old one if new is not uploaded
                catalogUrl: catalogUrl || existingData.catalogUrl // Keep old one if new is not uploaded
            };

            await setDoc(docRef, settingsData);
            showAlert('সেটিংস সফলভাবে সেভ করা হয়েছে।');
            loadSiteSettings(); // Reload to show new data
        } catch (error) {
            console.error("Error saving settings: ", error);
            showAlert('সেটিংস সেভ করতে সমস্যা হয়েছে।', 'error');
        }
        settingsLoader.style.display = 'none';
    });
}

// --- ২. হিরো স্লাইডার ---
const heroForm = document.getElementById('hero-form');
const heroList = document.getElementById('hero-list');
const heroLoader = document.getElementById('hero-loader');

// Load hero slides
const loadHeroSlides = async () => {
    heroLoader.style.display = 'block';
    heroList.innerHTML = ''; // Clear list
    const querySnapshot = await getDocs(collection(db, "heroSlides"));
    querySnapshot.forEach((doc) => {
        const slide = doc.data();
        heroList.innerHTML += `
            <div class="list-item">
                <img src="${slide.imageUrl}" height="40">
                <span>${slide.title}</span>
                <button class="delete-btn" data-id="${doc.id}" data-collection="heroSlides">ডিলিট</button>
            </div>
        `;
    });
    heroLoader.style.display = 'none';
}

// Save hero slide
if (heroForm) {
    heroForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        heroLoader.style.display = 'block';

        const title = heroForm.title.value;
        const description = heroForm.description.value;
        const imageFile = heroForm.image.files[0];

        if (!imageFile) {
            showAlert('অনুগ্রহ করে একটি ছবি আপলোড করুন।', 'error');
            heroLoader.style.display = 'none';
            return;
        }

        try {
            const imageUrl = await uploadFile(imageFile);
            await addDoc(collection(db, "heroSlides"), {
                title,
                description,
                imageUrl
            });
            showAlert('স্লাইড সফলভাবে যোগ করা হয়েছে।');
            heroForm.reset();
            loadHeroSlides();
        } catch (error) {
            console.error("Error adding slide: ", error);
            showAlert('স্লাইড যোগ করতে সমস্যা হয়েছে।', 'error');
        }
        heroLoader.style.display = 'none';
    });
}


// --- ৩. পণ্য ব্যবস্থাপনা ---
const productForm = document.getElementById('product-form');
const productList = document.getElementById('product-list');
const productLoader = document.getElementById('product-loader');

// Load products
const loadProducts = async () => {
    productLoader.style.display = 'block';
    productList.innerHTML = ''; // Clear list
    const querySnapshot = await getDocs(collection(db, "products"));
    querySnapshot.forEach((doc) => {
        const product = doc.data();
        productList.innerHTML += `
            <div class="list-item">
                <img src="${product.imageUrl || 'logo.png'}" height="40">
                <span>${product.name}</span>
                <button class="delete-btn" data-id="${doc.id}" data-collection="products">ডিলিট</button>
            </div>
        `;
    });
    productLoader.style.display = 'none';
}

// Save product
if (productForm) {
    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        productLoader.style.display = 'block';

        const name = productForm['prod-name'].value;
        const description = productForm['prod-desc'].value;
        const variants = productForm['prod-variants'].value.split(',').map(v => v.trim()); // 'a, b, c' -> ['a', 'b', 'c']
        const imageFile = productForm['prod-image'].files[0];

        try {
            const imageUrl = await uploadFile(imageFile);
            await addDoc(collection(db, "products"), {
                name,
                description,
                variants,
                imageUrl
            });
            showAlert('পণ্য সফলভাবে যোগ করা হয়েছে।');
            productForm.reset();
            loadProducts();
        } catch (error) {
            console.error("Error adding product: ", error);
            showAlert('পণ্য যোগ করতে সমস্যা হয়েছে।', 'error');
        }
        productLoader.style.display = 'none';
    });
}

// --- ৪. ক্যারিয়ার ব্যবস্থাপনা ---
const careerForm = document.getElementById('career-form');
const careerList = document.getElementById('career-list');
const careerLoader = document.getElementById('career-loader');

// Load jobs
const loadJobs = async () => {
    careerLoader.style.display = 'block';
    careerList.innerHTML = ''; // Clear list
    const querySnapshot = await getDocs(collection(db, "jobs"));
    querySnapshot.forEach((doc) => {
        const job = doc.data();
        careerList.innerHTML += `
            <div class="list-item">
                <span>${job.title} (${job.location})</span>
                <button class="delete-btn" data-id="${doc.id}" data-collection="jobs">ডিলিট</button>
            </div>
        `;
    });
    careerLoader.style.display = 'none';
}

// Save job
if (careerForm) {
    careerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        careerLoader.style.display = 'block';
        
        const title = careerForm['job-title'].value;
        const location = careerForm['job-location'].value;
        const description = careerForm['job-desc'].value;
        const qualification = careerForm['job-qual'].value;

        try {
            await addDoc(collection(db, "jobs"), {
                title,
                location,
                description,
                qualification
            });
            showAlert('চাকরির বিজ্ঞপ্তি সফলভাবে পোস্ট করা হয়েছে।');
            careerForm.reset();
            loadJobs();
        } catch (error) {
            console.error("Error adding job: ", error);
            showAlert('বিজ্ঞপ্তি পোস্ট করতে সমস্যা হয়েছে।', 'error');
        }
        careerLoader.style.display = 'none';
    });
}


// --- ডিলিট (Delete) ফাংশন (সকল সেকশনের জন্য) ---
document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-btn')) {
        const id = e.target.dataset.id;
        const collectionName = e.target.dataset.collection;

        if (confirm('আপনি কি এটি মুছে ফেলতে নিশ্চিত?')) {
            try {
                await deleteDoc(doc(db, collectionName, id));
                showAlert('সফলভাবে মুছে ফেলা হয়েছে।');
                
                // Refresh the correct list
                if (collectionName === 'heroSlides') loadHeroSlides();
                if (collectionName === 'products') loadProducts();
                if (collectionName === 'jobs') loadJobs();

            } catch (error) {
                console.error("Error deleting document: ", error);
                showAlert('মুছে ফেলতে সমস্যা হয়েছে।', 'error');
            }
        }
    }
});


// --- Initialize all loaders on page load ---
document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('.admin-wrapper')) {
        loadSiteSettings();
        loadHeroSlides();
        loadProducts();
        loadJobs();
    }
});