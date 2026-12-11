close all;
clear;
clc;
% Parameter festlegen
fs = 44100;             
duration = 0.5;          % Gesamtdauer des Tons in Sekunden
freq = 443;              
amplitude = 0.5;         


% Zeitvektor erstellen
t = linspace(0, duration, fs * duration)';
% Sinuston erzeugen
tone = amplitude * sin(2 * pi * freq * t);

fade_duration = 0.02;     % Dauer von Fade-In und Fade-Out in Sekunden
% Anzahl der Samples für Fade-In und Fade-Out berechnen
fade_samples = round(fade_duration * fs);

% Sinusförmige Fade-In- und Fade-Out-Kurven erstellen
fade_in = sin(linspace(0, pi/2, fade_samples))'.^2;
fade_out = sin(linspace(pi/2, 0, fade_samples))'.^2;
% Gesamte Hüllkurve zusammensetzen
envelope = [fade_in; ones(length(t) - 2 * fade_samples, 1); fade_out];
% Hüllkurve auf den Ton anwenden
faded_tone = tone .* envelope;

% Audio mit Fade-IN und -Out speichern
output_file = 'sinus_gefaded_Pipistrello.wav';
audiowrite(output_file, faded_tone, fs);

% Ton wiedergeben zur Kontrolle
sound(faded_tone, fs);

% Audio im Zeitbereich darstellen
figure;
subplot(3,1,1);
plot(t, tone);
title('Originaler Ton');
xlabel('Zeit (s)');
ylabel('Amplitude');
grid on;
xlim([0 0.1]);

subplot(3,1,2);
plot(t, faded_tone);
title('Ton mit sinusförmiger Hüllkurve Fade-In');
xlabel('Zeit (s)');
ylabel('Amplitude');
grid on;
xlim([0 0.1]);

subplot(3,1,3);
plot(t, faded_tone);
title('Ton mit sinusförmiger Hüllkurve Fade-Out');
xlabel('Zeit (s)');
ylabel('Amplitude');
grid on;
xlim([0.4 0.5]);