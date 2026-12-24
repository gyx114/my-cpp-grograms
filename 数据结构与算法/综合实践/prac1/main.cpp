#include "binomial_heap.hpp"
#include <iostream>

using namespace gyx;

int main()
{
    binomial_heap<int> hp;
    int arr[] = {1, 5, 5, 3, 7, 5, 9, 2, 7, 3, 1, 0, 10, 4};
    for (auto i : arr)
    {
        hp.push(i);
    }
    while (!hp.empty())
    {
        std::cout << hp.pop() << " ";
    }
}
