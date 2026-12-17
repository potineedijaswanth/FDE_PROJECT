import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-sign-in',
  imports: [ReactiveFormsModule],
  templateUrl: './sign-in.html',
  styleUrl: './sign-in.scss',
})
export class SignIn {
  readonly form;
  readonly showPassword = signal(false);
  readonly message = signal('');
  readonly pending = signal(false);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
    });
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  submit(): void {
    this.message.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.message.set('Enter both your email and password.');
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.pending.set(true);
    this.auth.login(username, password).subscribe({
      next: () => {
        this.pending.set(false);
        void this.router.navigateByUrl('/leads');
      },
      error: (error: { status?: number }) => {
        this.pending.set(false);
        if (error.status === 0 || error.status === 503) {
          this.message.set('Sign-in is unavailable. Try again later.');
          return;
        }
        this.message.set('Sign-in failed.');
      },
    });
  }
}
