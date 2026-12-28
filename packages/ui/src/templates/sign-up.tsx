/**
 * @title Sign Up
 * @category Start
 * @description Name, email and password on one page, then a code. It checks as you type and only complains once you are done.
 * @tags form, auth, validation
 * @keep errors waiting until a field has been filled in
 */
import { useState } from 'react';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Checkbox } from '../components/checkbox';
import { Icon } from '../components/icon';
import { Input } from '../components/input';
import { OtpInput } from '../components/otp-input';
import { ProgressBar } from '../components/progress-bar';
import { useWide } from '../components/panes';
import { Heading, Paragraph, Text, View, XStack, YStack } from '../design';
import { TextReveal } from '../motion/text-reveal';
import { Scenery } from '../laboratory/scenery';
import { Scroller } from './shared';

export interface SignUpProps {
  /** @default 'Kinora' */
  brand?: string;
  /** Create the account and send a code. */
  onSubmit?: (form: { name: string; email: string; password: string }) => Promise<unknown>;
  /** Return true when the code is right. Any six digits pass by default. */
  onVerify?: (code: string) => Promise<boolean>;
}

const strength = (p: string) => [p.length >= 8, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), p.length >= 12 || /[^\w]/.test(p)].filter(Boolean).length;
const WORDS = ['Use 8 characters or more', 'Easy to guess', 'Getting there', 'Good', 'Strong'];

export function SignUp({ brand = 'Kinora', onSubmit = async () => {}, onVerify = async () => true }: SignUpProps) {
  const [step, setStep] = useState<'form' | 'code' | 'done'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const [code, setCode] = useState('');
  const wide = useWide();
  const [status, setStatus] = useState<'idle' | 'wrong' | 'right'>('idle');
  const goodEmail = /^\S+@\S+\.\S{2,}$/.test(email);
  const score = strength(password);
  const ready = name.trim().length > 1 && goodEmail && password.length >= 8 && agreed;

  const submit = async () => {
    setBusy(true);
    setFailed(undefined);
    try {
      await onSubmit({ name, email, password });
      setStep('code');
    } catch {
      setFailed('We could not create the account. Try again.');
    } finally {
      setBusy(false);
    }
  };
  const verify = async (value: string) => {
    const ok = await onVerify(value).catch(() => false);
    setStatus(ok ? 'right' : 'wrong');
    if (ok) setTimeout(() => setStep('done'), 700);
  };

  return (
    <View flex={1} flexDirection="row">
      {wide ? <View flex={1}><Scenery index={0} /></View> : null}
      <View flex={1} minW={0}>
        <Scroller gap={22} padding={22}>
          <XStack items="center" gap="2" pt="4">
            <View w={34} h={34} rounded="4" bg="accent-9" items="center" justify="center"><Icon name="sparkle" size={18} color="on-accent" filled /></View>
            <Text fontFamily="heading" fontWeight="700" fontSize="6">{brand}</Text>
          </XStack>
          <Animated.View key={step} entering={FadeInRight.duration(320)} exiting={FadeOutLeft.duration(160)} style={{ gap: 20 }}>
            {step === 'form' ? (
              <>
                <YStack gap="2"><TextReveal size={36}>Make an account</TextReveal><Paragraph>It takes about a minute.</Paragraph></YStack>
                <Input label="Name" value={name} onChangeText={setName} icon="user" />
                <Input label="Email" value={email} onChangeText={setEmail} icon="mail" error={email.includes('@') && email.includes('.') && !goodEmail ? 'That address looks unfinished' : undefined} />
                <YStack gap="2">
                  <Input label="Password" value={password} onChangeText={setPassword} icon="lock" secure />
                  <ProgressBar value={(password ? Math.max(1, score) : 0) * 25} thickness={5} />
                  <Text fontSize="3" color="muted">{password ? WORDS[Math.max(1, score)] : WORDS[0]}</Text>
                </YStack>
                <Checkbox checked={agreed} onCheckedChange={setAgreed} label="I agree to the terms" />
                {failed ? <Text color="critical">{failed}</Text> : null}
                <Button size="lg" full onPress={submit} disabled={!ready} loading={busy}>Create account</Button>
              </>
            ) : step === 'code' ? (
              <>
                <YStack gap="2"><TextReveal size={36}>Check your mail</TextReveal><Paragraph>{`We sent six digits to ${email}.`}</Paragraph></YStack>
                <OtpInput value={code} onChangeText={(c) => { setCode(c); setStatus('idle'); }} onComplete={verify} status={status} />
                {status === 'wrong' ? <Text color="critical">That code does not match. Check it and try again.</Text> : null}
                <Button look="ghost" icon="arrow-left" onPress={() => setStep('form')}>Use another address</Button>
              </>
            ) : (
              <YStack items="center" gap="4" pt="10">
                <View w={92} h={92} rounded="full" bg="accent-9" items="center" justify="center"><Icon name="check" size={44} color="on-accent" strokeWidth={2.4} /></View>
                <Heading level={1}>{`Hello, ${name.trim().split(' ')[0]}`}</Heading>
                <Paragraph>Your account is ready.</Paragraph>
              </YStack>
            )}
          </Animated.View>
        </Scroller>
      </View>
    </View>
  );
}
