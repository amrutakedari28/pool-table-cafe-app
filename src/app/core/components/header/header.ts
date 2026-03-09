import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [
        CommonModule,
        MatToolbarModule,
        MatButtonModule,
        MatIconModule,
        RouterModule
    ],
    templateUrl: './header.html',
    styleUrl: './header.css'
})
export class HeaderComponent {

    constructor(private router: Router) { }

    openQR() {
        const url = window.location.origin + '/join';
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(url)}`;

        // Open in a popup for printing
        const win = window.open('', '_blank', 'width=600,height=800');
        if (win) {
            win.document.write(`
        <html>
          <head>
            <title>Common Venue QR Code</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; text-align: center; padding: 40px; }
              .container { border: 2px solid #333; padding: 40px; border-radius: 20px; display: inline-block; }
              h1 { margin: 0 0 20px 0; color: #333; font-size: 2.5em; }
              h2 { margin: 0 0 40px 0; color: #666; font-weight: normal; }
              img { border: 10px solid white; box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
              .footer { margin-top: 40px; color: #888; font-size: 0.9em; }
              @media print {
                .no-print { display: none; }
                body { padding: 0; margin: 0; display: flex; justify-content: center; align-items: center; height: 100vh; }
                .container { border: none; }
              }
            </style>
          </head>
          <body>
            <div class="no-print" style="margin-bottom: 20px;">
              <button onclick="window.print()" style="padding: 10px 20px; font-size: 1.2em; cursor: pointer;">PRINT THIS QR</button>
            </div>
            <div class="container">
              <h1>Scan to Join</h1>
              <h2>Our Loyalty Program</h2>
              <img src="${qrUrl}" alt="Venue QR Code" width="300" height="300" />
              <div class="footer">Scan with your phone camera to register</div>
            </div>
          </body>
        </html>
      `);
        }
    }
}
