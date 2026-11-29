#!/usr/bin/perl
use strict;
use warnings;

# Perl basics: arrays, hashes and regular expressions
$| = 1;

sub ask {
    my ($prompt) = @_;
    print $prompt;
    my $line = <STDIN>;
    exit 0 unless defined $line;
    chomp $line;
    return $line;
}

my %year = (Perl => 1987, Python => 1991, Ruby => 1995, PHP => 1995, JavaScript => 1995, Rust => 2015);
for my $l (sort { $year{$a} <=> $year{$b} } keys %year) {
    print "$l appeared in $year{$l}\n";
}

while (1) {
    my $text = ask("Type some text with email addresses (empty to quit): ");
    last if $text eq '';
    my @emails = $text =~ /([\w.+-]+\@[\w-]+\.[\w.]+)/g;
    print @emails ? "Found: @emails\n" : "No email addresses found.\n";
    my @words = split /\s+/, $text;
    print "That was ", scalar(@words), " words.\n";
}
