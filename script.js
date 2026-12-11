// Proteksi halaman: semua halaman selain login memerlukan sesi admin.
document.addEventListener("DOMContentLoaded", () => {
    const isLoginPage = window.location.pathname.toLowerCase().endsWith("login.html");
    if (!isLoginPage && sessionStorage.getItem("zealthLogin") !== "true") {
        window.location.replace("login.html");
        return;
    }
});

// Fitur reservasi hanya untuk pasien (dokter tidak melakukan reservasi untuk dirinya sendiri).
// Tambahkan role lain ke daftar ini jika ingin diberi akses.
const ROLE_BOLEH_RESERVASI = ["pasien"];

function bolehReservasi() {
    return ROLE_BOLEH_RESERVASI.includes(sessionStorage.getItem("zealthRole"));
}

document.addEventListener("DOMContentLoaded", () => {
    if (bolehReservasi()) return;

    // Sembunyikan semua tombol/tautan menuju form reservasi
    document.querySelectorAll(".akses-pasien").forEach(el => { el.style.display = "none"; });

    // Ganti form reservasi dengan keterangan
    const bagianReservasi = document.querySelector("section#reservasi");
    if (bagianReservasi) {
        bagianReservasi.innerHTML = `
            <h2>Buat Reservasi</h2>
            <p style="text-align:center;">Fitur reservasi hanya tersedia untuk akun pasien.</p>`;
    }
});

// Untuk Searching Dokter Pada Halaman Beranda 
const doctors = [
    { name: "Drg. Cindy Law", spesialis: "Dokter Gigi", id: "cindy" },
    { name: "Dr. Kenny Gilbert", spesialis: "Dokter Kulit", id: "kenny" },
    { name: "Drg. Chrestella Glacia", spesialis: "Dokter Gigi", id: "chrestella" },
    { name: "Dr. Randy Pratama", spesialis: "Dokter Kandungan", id: "randy" },
    { name: "Dr. Li Wen", spesialis: "Dokter THT", id: "liwen" },
    { name: "Dr. Zhang Wei", spesialis: "Dokter Jantung", id: "zhangwei" }
];

// Bagian Search Doctor
function searchDoctor() {
    const input = document.getElementById("searchInput").value.toLowerCase();
    const resultBox = document.getElementById("searchResult");

    // kalau hasil sudah ada, klik cari lagi = reset
    if (resultBox.innerHTML.trim() !== "") {
        resultBox.innerHTML = "";
        return;
    }

    const filtered = doctors.filter(doc =>
        doc.name.toLowerCase().includes(input)
    );

    if (filtered.length === 0) {
        resultBox.innerHTML = `<div class="not-found">Pencarian Tidak Ditemukan</div>`;
        return;
    }

    filtered.forEach(doc => {
        resultBox.innerHTML += `
            <div class="search-item" onclick="goToDoctor('${doc.id}')">
                <strong>${doc.name}</strong><br>
                <small>${doc.spesialis}</small>
            </div>
        `;
    });
}
function goToDoctor(id) {
    sessionStorage.setItem("scrollDoctor", id);
    window.location.href = "doctor.html";
}
// Untuk Memperjelas Bagian Dokter yang dicari 
document.addEventListener("DOMContentLoaded", () => {
    const id = sessionStorage.getItem("scrollDoctor");

    if (!id) return;

    const target = document.getElementById(id);

    if (target) {
        target.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        // Highlight sementara
        target.style.transition = "0.3s";
        target.style.boxShadow = "0 0 20px #4CAF50";

        setTimeout(() => {
            target.style.boxShadow = "";
        }, 2000);
    }

    sessionStorage.removeItem("scrollDoctor");
});

// Auto Search saat Mengetik
document.addEventListener("DOMContentLoaded", function () {
    const input = document.getElementById("searchInput");
    if (input) {
        input.addEventListener("keyup", searchDoctor);
    }
});


// Melihat Jadwal Dokter Secara Pop up
function toggleJadwal(id) {
    const el = document.getElementById(id);
    el.classList.toggle("active");
}

// Penyinkronan Jadwal Dokter untuk menjadi opsi jadwal pada form reservasi

const jadwalDokter = {
    cindy: [
        { klinik:"Zealth Medical Center",hari: 1, mulai: "08:00", selesai: "12:00" }, // Senin
        { klinik:"Siloam Hospital",hari: 3, mulai: "10:00", selesai: "14:00" }  // Rabu
    ],

    kenny: [
        { klinik:"Vitalis Care Hospital",hari: 1, mulai: "09:00", selesai: "11:00" },
        { klinik:"Kenny Private Clinic",hari: 4, mulai: "18:00", selesai: "20:00" }
    ],

    chrestella: [
        { klinik:"Aurora Care Hospital",hari: 3, mulai: "10:00", selesai: "17:00" },
        { klinik:"Zealth Medical Center",hari: 5, mulai: "17:00", selesai: "19:00" }
    ],

    randy: [
        { klinik:"PrimeLife Hospital",hari: 3, mulai: "12:00", selesai: "18:30" },
        { klinik:"Klinik Randy Sukses",hari: 6, mulai: "09:00", selesai: "11:00" }
    ],

    liwen: [
        { klinik:"Harmony Health Hospital",hari: 2, mulai: "12:00", selesai: "17:30" },
        { klinik:"Zealth Medical Care",hari: 4, mulai: "10:30", selesai: "16:00" }
    ],

    zhangwei: [
        { klinik:"Nusantara Medika Hospital",hari: 4, mulai: "15:00", selesai: "19:00" },
        { klinik:"Klinik Jantung Sehat",hari: 5, mulai: "10:00", selesai: "18:00" }
    ]
};
const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

// Ubah "YYYY-MM-DD" menjadi nomor hari (0 = Minggu) tanpa pergeseran zona waktu
function hariDariTanggal(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d).getDay();
}

// Jadwal praktik dokter pada tanggal tertentu (null jika tidak praktik)
function cariJadwal(dokterId, tanggalStr) {
    if (!dokterId || !tanggalStr || !jadwalDokter[dokterId]) return null;
    const hari = hariDariTanggal(tanggalStr);
    return jadwalDokter[dokterId].find(j => j.hari === hari) || null;
}

// Menyinkronkan dokter -> jadwal -> lokasi praktik -> jam yang bisa dipilih.
// Lokasi tidak bisa dipilih manual; selalu mengikuti dokter dan tanggal yang dipilih.
function updateLokasi() {
    const dokter = document.getElementById("doctorSelect");
    const lokasi = document.getElementById("lokasiSelect");
    const tanggal = document.getElementById("tanggalReservasi");
    const waktu = document.getElementById("waktuReservasi");
    const info = document.getElementById("infoJadwal");
    if (!dokter || !lokasi) return;

    // Tanggal yang sudah dipilih dikosongkan jika dokter baru tidak praktik di hari itu
    if (dokter.value && tanggal && tanggal.value && !cariJadwal(dokter.value, tanggal.value)) {
        tanggal.value = "";
    }

    const jadwal = cariJadwal(dokter.value, tanggal ? tanggal.value : "");

    if (info) {
        info.textContent = dokter.value
            ? "Jadwal praktik: " + jadwalDokter[dokter.value]
                .map(j => `${NAMA_HARI[j.hari]} ${j.mulai}-${j.selesai} (${j.klinik})`)
                .join("; ")
            : "";
    }

    lokasi.value = jadwal ? jadwal.klinik : "";
    lokasi.placeholder = dokter.value
        ? "Terisi otomatis setelah memilih tanggal"
        : "Pilih dokter terlebih dahulu";

    // Hanya jam praktik dokter pada lokasi tersebut yang dapat dipilih
    if (waktu) {
        Array.from(waktu.options).forEach(opt => {
            if (!opt.value) return;
            opt.disabled = !!jadwal && !(opt.value >= jadwal.mulai && opt.value < jadwal.selesai);
        });
        if (waktu.selectedOptions[0] && waktu.selectedOptions[0].disabled) waktu.value = "";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const dokter = document.getElementById("doctorSelect");
    const tanggal = document.getElementById("tanggalReservasi");
    const waktu = document.getElementById("waktuReservasi");
    if (!dokter || !tanggal || !waktu) return;

    // Tidak boleh memilih tanggal yang sudah lewat
    const now = new Date();
    tanggal.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    tanggal.addEventListener("change", () => {
        if (!dokter.value) {
            alert("Pilih dokter terlebih dahulu");
            tanggal.value = "";
            return;
        }
        if (!cariJadwal(dokter.value, tanggal.value)) {
            alert("Jadwal Tidak Tersedia");
            tanggal.value = "";
        }
        updateLokasi();
    });

    // Tombol "Buat Janji" di doctor.html mengirim ?doctor=<id>
    const doctorValue = new URLSearchParams(window.location.search).get("doctor");
    if (doctorValue && jadwalDokter[doctorValue]) {
        dokter.value = doctorValue;
    }
    updateLokasi();
});

// Validasi Inputan Nama,Nomor Telepon,NIK
document.addEventListener("DOMContentLoaded", () => {

    const nama = document.getElementById("NamaLengkap");
    const noHP = document.getElementById("NoHP");
    const nik = document.getElementById("NIK");
    const dokter = document.getElementById("doctorSelect");
    const lokasi = document.getElementById("lokasiSelect");
    const tanggal = document.getElementById("tanggalReservasi");
    const waktu = document.getElementById("waktuReservasi");


    const errorNama = document.getElementById("ErrorNama");
    const errorHP = document.getElementById("ErrorHP");
    const errorNIK = document.getElementById("ErrorNIK");

    // Halaman tanpa form reservasi tidak perlu validasi ini
    if (!nama || !noHP || !nik) return;

    // VALIDASI NAMA
    nama.addEventListener("input", () => {
        const regex = /^[A-Za-z\s]+$/;

        if (!regex.test(nama.value)) {
            errorNama.innerText = "Masukkan Nama dengan Tipe Data yang Tepat";
        } else {
            errorNama.innerText = "";
        }
    });

    // VALIDASI NOMOR HP (HANYA ANGKA)
    noHP.addEventListener("input", () => {
        // hapus selain angka
        noHP.value = noHP.value.replace(/\D/g, "");
        if (noHP.value.length > 13) {
            noHP.value = noHP.value.slice(0, 13);
        }

        if (noHP.value.length < 11) {
            errorHP.innerText = "Nomor telepon anda tidak valid karena harus berkisaran 11-13 angka";
        } else {
            errorHP.innerText = "";
        }
    });

    // VALIDASI NIK

    nik.addEventListener("input", () => {
        nik.value = nik.value.replace(/\D/g, "");

        const regex = /^[0-9]+$/;

        if (nik.value.length !== 16) {
            errorNIK.innerText = "NIK harus 16 digit";
        } else {
            errorNIK.innerText = "";
        }

        if (!regex.test(nik.value) && nik.value !== "") {
            errorNIK.innerText = "Masukkan NIK dengan Tipe Data yang Tepat!";
        }
    });
})  

// Simpan Data form agar bisa dimunculkan dan dicek untuk mencegah 2 pasien memilih jadwal reservasi yang sama
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("reservationForm");

    if (!form) return;

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        if (!bolehReservasi()) {
            alert("Fitur reservasi hanya tersedia untuk akun pasien.");
            return;
        }

        const dokterSelect = document.getElementById("doctorSelect");
        const lokasiSelect = document.getElementById("lokasiSelect");
        const tanggalInput = document.getElementById("tanggalReservasi");
        const waktuInput = document.getElementById("waktuReservasi");
        if (!dokterSelect.value || !lokasiSelect.value || !tanggalInput.value || !waktuInput.value) {
            alert("Dokter, lokasi praktik, tanggal, dan jam wajib diisi.");
            return;
        }

        const data = {
            nama: document.getElementById("NamaLengkap").value.trim(),
            dokter: dokterSelect.options[dokterSelect.selectedIndex].text,
            dokterId: dokterSelect.value,
            lokasi: lokasiSelect.value,
            tanggal: tanggalInput.value,
            waktu: waktuInput.value
        };

        let reservasi = JSON.parse(localStorage.getItem("reservasi")) || [];

        //  CEK APAKAH SUDAH ADA YANG BOOK
        const sudahAda = reservasi.some(r =>
            r.dokter === data.dokter &&
            r.lokasi === data.lokasi &&
            r.tanggal === data.tanggal &&
            r.waktu === data.waktu
        );

        if (sudahAda) {
            alert("Reservasi Sudah di book pasien lain");
            return;
        }

        //SIMPAN JIKA AMAN
        reservasi.push(data);
        localStorage.setItem("reservasi", JSON.stringify(reservasi));

        // MEMUNCULKAN ALERT
        alert("Submit Berhasil");

        // redirect opsional
        window.location.href = "reservasi.html";
    });
});

// Menampilkan dan mengelola data pada halaman reservasi.html
 document.addEventListener("DOMContentLoaded", () => {
    const tbody = document.querySelector("#tabelReservasi tbody");
    if (!tbody) return;

    function getReservasi() {
        return JSON.parse(localStorage.getItem("reservasi")) || [];
    }

    function render() {
        const reservasi = getReservasi();
        tbody.innerHTML = "";

        reservasi.forEach((data, index) => {
            const row = document.createElement("tr");
            [data.nama, data.dokter, data.lokasi, data.tanggal, data.waktu].forEach(value => {
                const td = document.createElement("td");
                td.textContent = value || "-";
                row.appendChild(td);
            });

            const actionCell = document.createElement("td");
            const actionContainer = document.createElement("div");
            actionContainer.className = "aksi-reservasi";

            const editButton = document.createElement("button");
            editButton.textContent = "Ubah";
            editButton.type = "button";
            editButton.className = "btn-edit";
            editButton.onclick = () => editData(index);

            const cancelButton = document.createElement("button");
            cancelButton.textContent = "Batal";
            cancelButton.type = "button";
            cancelButton.className = "btn-batal";
            cancelButton.onclick = () => batalReservasi(index);

            actionContainer.append(editButton, cancelButton);
            actionCell.appendChild(actionContainer);
row.appendChild(actionCell);
            tbody.appendChild(row);
        });
    }

    function batalReservasi(index) {
        const reservasi = getReservasi();
        if (!confirm("Apakah Anda yakin ingin membatalkan reservasi ini?")) return;
        reservasi.splice(index, 1);
        localStorage.setItem("reservasi", JSON.stringify(reservasi));
        render();
    }

    function editData(index) {
        const reservasi = getReservasi();
        const data = reservasi[index];
        const row = tbody.rows[index];
        if (!data || !row) return;

        row.innerHTML = `
            <td><input type="text" id="editNama" aria-label="Nama pasien" required></td>
            <td>${escapeHTML(data.dokter)}</td>
            <td>${escapeHTML(data.lokasi)}</td>
            <td>${escapeHTML(data.tanggal)}</td>
            <td><input type="time" id="editWaktu" aria-label="Jam reservasi" required></td>
            <td>
                <button type="button" id="simpanEdit">Simpan</button>
                <button type="button" id="batalEdit">Batal</button>
            </td>`;
        row.querySelector("#editNama").value = data.nama || "";
        row.querySelector("#editWaktu").value = data.waktu || "";
        row.querySelector("#simpanEdit").onclick = () => simpanData(index);
        row.querySelector("#batalEdit").onclick = render;
    }

    function simpanData(index) {
        const nama = document.getElementById("editNama").value.trim();
        const waktu = document.getElementById("editWaktu").value;
        if (!nama || !waktu) {
            alert("Nama pasien dan jam reservasi wajib diisi.");
            return;
        }
        const reservasi = getReservasi();
        const target = reservasi[index];
        const bentrok = reservasi.some((r, i) => i !== index &&
            r.dokter === target.dokter && r.lokasi === target.lokasi &&
            r.tanggal === target.tanggal && r.waktu === waktu);
        if (bentrok) {
            alert("Jam tersebut sudah digunakan pada reservasi lain.");
            return;
        }
        reservasi[index] = { ...target, nama, waktu };
        localStorage.setItem("reservasi", JSON.stringify(reservasi));
        render();
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        }[char]));
    }

    render();
});

/* =============================
   LOGIN ZEALTH
============================= */

// Daftar akun terdaftar. Role ditentukan dari data akun, bukan dipilih di halaman login.
// Akun pasien dan dokter di bawah ini hanya akun demo untuk pengujian.
const daftarAkunZealth = [
    { email: "zealthadmin01.hospital@gmail.com", password: "HosAdm01", role: "admin" },
    { email: "pasien.demo@zealth.com", password: "Pasien01", role: "pasien" },
    { email: "dokter.demo@zealth.com", password: "Dokter01", role: "dokter" }
];

function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail")
        .value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const error = document.getElementById("loginError");

    error.textContent = "";

    // Periksa apakah email terdaftar
    const akun = daftarAkunZealth.find(a => a.email.toLowerCase() === email);
    if (!akun) {
        error.textContent =
            "Email tidak terdaftar, silakan datang ke rumah sakit terdekat untuk mendaftar.";
        return;
    }

    // Email terdaftar, periksa kata sandi
    if (password !== akun.password) {
        error.textContent = "Email atau kata sandi salah.";
        return;
    }

    // Login berhasil: role diambil dari data akun
    sessionStorage.setItem("zealthLogin", "true");
    sessionStorage.setItem("zealthUser", akun.email);
    sessionStorage.setItem("zealthRole", akun.role);

    // Admin ke pusat informasi, role lain ke beranda
    window.location.href = akun.role === "admin" ? "about.html" : "index.html";
}


// Pasang event listener hanya jika form login tersedia
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
}