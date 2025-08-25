import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; 
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-upload',
  imports: [CommonModule, HttpClientModule],
//   luego paso el template a un archivo HTML
  template: `
    <h2>Subir Archivo</h2>
    <input type="file" (change)="onFileSelected($event)" />
    <button (click)="onUpload()">Subir</button>
  `,
})
export class UploadComponent {
  selectedFile: File | null = null;
  

  constructor(private http: HttpClient) { }
  
  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0] as File;
  }
  
  onUpload() {
    if (this.selectedFile) {
      const formData = new FormData();
      formData.append('file', this.selectedFile, this.selectedFile.name);
    //   cambiar el URL
      this.http.post('http://localhost:3000/files/upload', formData).subscribe({
        next: (response) => console.log('Archivo subido con éxito:', response),
        error: (error) => console.error('Error al subir el archivo:', error)
      });
    }
  }
}