#!/bin/bash
# Variables, read, loops and conditionals
read -p "What's your name? " name
echo "Hello, ${name:-stranger}!"
read -p "Pick a number from 1 to 9: " n
for i in 1 2 3 4 5 6 7 8 9 10; do
  echo "$i x $n = $((i * n))"
done
if [ "$n" -gt 5 ]; then
  echo "$n is a big number!"
else
  echo "$n is a nice small number."
fi
