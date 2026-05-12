// Load profile on start
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch('/api/profile');
        const data = await res.json();
        document.getElementById('profileJson').value = JSON.stringify(data, null, 2);
    } catch (err) {
        alert("Failed to load profile DB.");
    }
});

// Save Profile
document.getElementById('saveProfileBtn').addEventListener('click', async () => {
    const btn = document.getElementById('saveProfileBtn');
    try {
        const profileData = JSON.parse(document.getElementById('profileJson').value);
        btn.textContent = "Saving...";
        await fetch('/api/profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });
        btn.textContent = "✅ Saved";
        setTimeout(() => btn.textContent = "💾 Save Profile DB", 2000);
    } catch (err) {
        alert("Invalid JSON format in Profile DB.");
        btn.textContent = "💾 Save Profile DB";
    }
});

// Main Generator Function
async function generate(type) {
    const btnMap = {
        'resume': 'btnResume',
        'cover-letter': 'btnCover',
        'email': 'btnEmail'
    };
    const outMap = {
        'resume': 'outResume',
        'cover-letter': 'outCover',
        'email': 'outEmail'
    };

    const btn = document.getElementById(btnMap[type]);
    const outBox = document.getElementById(outMap[type]);
    const originalText = btn.textContent;

    const jobDescription = document.getElementById('jobDescription').value;
    const baseLatex = document.getElementById('baseLatex').value;
    let profile;

    try {
        profile = JSON.parse(document.getElementById('profileJson').value);
    } catch (e) {
        return alert("Profile DB contains invalid JSON.");
    }

    if (!jobDescription) return alert("Please enter a Job Description.");
    if (type === 'resume' && !baseLatex) return alert("Please enter your Base LaTeX Template.");

    btn.textContent = "⏳ Generating...";
    btn.disabled = true;
    outBox.value = "Analyzing requirements and writing...";

    try {
        const res = await fetch(`/api/generate-${type}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile, jobDescription, baseLatex })
        });

        const data = await res.json();
        
        if (res.ok) {
            outBox.value = data.result;
        } else {
            outBox.value = `Error: ${data.error}`;
        }
    } catch (err) {
        outBox.value = `Network Error: ${err.message}`;
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}